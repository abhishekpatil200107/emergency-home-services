import ServiceRequest from "../models/ServiceRequest.js";
import Technician from "../models/Technician.js";
import { autoDispatchTechnician } from "./dispatchEngine.js";

const getTimeoutSeconds = () =>
  Math.max(1, Number(process.env.ASSIGNMENT_TIMEOUT_SECONDS) || 45);

const RECOVERY_DELAY_MS = 60 * 1000;

async function releaseTechnician(technicianId, requestId) {
  if (!technicianId) return;

  await Technician.findOneAndUpdate(
    {
      _id: technicianId,
      activeJob: requestId,
    },
    {
      $set: {
        activeJob: null,
        availability: "available",
      },
    },
    { returnDocument: "after" }
  );
}

async function findAndClaimNextTechnician(request) {
  const excludedIds = [
    ...(request.previousTechnicians || []).map(String),
    ...(request.assignedTechnician
      ? [String(request.assignedTechnician)]
      : []),
  ];

  return await autoDispatchTechnician({
    serviceType: request.serviceType,
    coordinates: request.location.coordinates,
    requestId: request._id,
    excludedIds,
  });
}

async function processOneExpiredAssignment(candidate, io) {
  const oldTechnicianId = candidate.assignedTechnician;

  // Atomically claim the expired request for reassignment
  const lockedRequest = await ServiceRequest.findOneAndUpdate(
    {
      _id: candidate._id,
      status: "assigned",
      assignedTechnician: oldTechnicianId,
      acceptanceDeadline: { $lte: new Date() },
    },
    {
      $set: { status: "reassigning" },
    },
    { returnDocument: "after" }
  );

  if (!lockedRequest) return;

  let replacementResult = null;

  try {
    replacementResult = await findAndClaimNextTechnician(lockedRequest);

    if (replacementResult) {
      const { technician: replacement, distanceKm, estimatedArrivalMinutes } =
        replacementResult;
      const now = new Date();

      const updatedRequest = await ServiceRequest.findOneAndUpdate(
        {
          _id: lockedRequest._id,
          status: "reassigning",
        },
        {
          $set: {
            status: "assigned",
            assignedTechnician: replacement._id,
            assignedAt: now,
            acceptanceDeadline: new Date(
              now.getTime() + getTimeoutSeconds() * 1000
            ),
            distanceKm,
            estimatedArrivalMinutes,
          },
          $inc: { dispatchAttempts: 1 },
          $addToSet: {
            previousTechnicians: oldTechnicianId,
          },
        },
        { returnDocument: "after", runValidators: true }
      )
        .populate("customer", "name email phone")
        .populate({
          path: "assignedTechnician",
          populate: { path: "user", select: "name phone" },
        });

      if (!updatedRequest) {
        await releaseTechnician(replacement._id, lockedRequest._id);
        return;
      }

      await releaseTechnician(oldTechnicianId, lockedRequest._id);

      if (io) {
        // Customer notification
        io.to(`request:${updatedRequest._id}`).emit(
          "request:updated",
          updatedRequest
        );

        // Previous technician: job reassigned/timed out
        if (oldTechnicianId) {
          io.to(`technician:${oldTechnicianId.toString()}`).emit(
            "job:timeout",
            { requestId: updatedRequest._id }
          );
        }

        // Replacement technician: new job assignment
        io.to(`technician:${replacement._id.toString()}`).emit(
          "job:assigned",
          updatedRequest
        );

        // Admin notification
        io.to("admin_room").emit("admin:request:updated", updatedRequest);
      }

      console.log(
        `[Auto-Dispatch] Request ${updatedRequest._id} timed out and auto-reassigned to technician ${replacement._id}.`
      );

      return;
    }

    // No replacement candidate found: mark unassigned
    const unassignedRequest = await ServiceRequest.findOneAndUpdate(
      {
        _id: lockedRequest._id,
        status: "reassigning",
      },
      {
        $set: {
          status: "unassigned",
          assignedTechnician: null,
          assignedAt: null,
          acceptanceDeadline: null,
        },
        $addToSet: {
          previousTechnicians: oldTechnicianId,
        },
      },
      { returnDocument: "after", runValidators: true }
    )
      .populate("customer", "name email phone");

    if (unassignedRequest) {
      await releaseTechnician(oldTechnicianId, lockedRequest._id);

      if (io) {
        io.to(`request:${unassignedRequest._id}`).emit(
          "request:updated",
          unassignedRequest
        );
        if (oldTechnicianId) {
          io.to(`technician:${oldTechnicianId.toString()}`).emit(
            "job:timeout",
            { requestId: unassignedRequest._id }
          );
        }
        io.to(`role:${unassignedRequest.serviceType}`).emit("job:new_pool_request", unassignedRequest);
        io.to("technicians_room").emit("request:pool:updated", unassignedRequest);
        io.to("admin_room").emit("admin:request:updated", unassignedRequest);
      }

      console.log(
        `[Auto-Dispatch] Request ${unassignedRequest._id} marked unassigned; attempting recovery in background.`
      );
    }
  } catch (error) {
    if (replacementResult?.technician) {
      await releaseTechnician(replacementResult.technician._id, lockedRequest._id);
    }

    await ServiceRequest.findOneAndUpdate(
      {
        _id: lockedRequest._id,
        status: "reassigning",
      },
      {
        $set: {
          status: "assigned",
          assignedTechnician: oldTechnicianId,
        },
      }
    );

    console.error("Reassignment error:", error.message);
  }
}

async function recoverStaleReassigningRequests() {
  const recoveryCutoff = new Date(Date.now() - RECOVERY_DELAY_MS);

  const staleRequests = await ServiceRequest.find({
    status: "reassigning",
    updatedAt: { $lte: recoveryCutoff },
  }).select("_id assignedTechnician");

  for (const stale of staleRequests) {
    await ServiceRequest.findOneAndUpdate(
      {
        _id: stale._id,
        status: "reassigning",
      },
      {
        $set: {
          status: "assigned",
        },
      }
    );
  }
}

// Background auto-dispatch loop for unassigned or pending requests
async function autoDispatchUnassignedRequests(io) {
  try {
    const unassignedRequests = await ServiceRequest.find({
      status: { $in: ["unassigned", "pending"] },
      assignedTechnician: null,
    }).limit(5);

    for (const req of unassignedRequests) {
      const dispatchResult = await autoDispatchTechnician({
        serviceType: req.serviceType,
        coordinates: req.location.coordinates,
        requestId: req._id,
        excludedIds: req.previousTechnicians || [],
      });

      if (dispatchResult) {
        const now = new Date();
        req.assignedTechnician = dispatchResult.technician._id;
        req.assignedAt = now;
        req.acceptanceDeadline = new Date(
          now.getTime() + getTimeoutSeconds() * 1000
        );
        req.status = "assigned";
        req.distanceKm = dispatchResult.distanceKm;
        req.estimatedArrivalMinutes = dispatchResult.estimatedArrivalMinutes;
        req.dispatchAttempts = (req.dispatchAttempts || 0) + 1;
        await req.save();

        const populated = await ServiceRequest.findById(req._id)
          .populate("customer", "name email phone")
          .populate({
            path: "assignedTechnician",
            populate: { path: "user", select: "name phone" },
          });

        if (io) {
          io.to(`request:${req._id}`).emit("request:updated", populated);
          io.to(`technician:${dispatchResult.technician._id.toString()}`).emit(
            "job:assigned",
            populated
          );
          io.to("admin_room").emit("admin:request:updated", populated);
        }
        console.log(
          `[Auto-Dispatch] Automatically matched unassigned emergency request #${req._id.toString().slice(-6)} to technician ${dispatchResult.technician._id}`
        );
      }
    }
  } catch (err) {
    console.error("Auto-dispatch unassigned worker error:", err.message);
  }
}

export function startAssignmentTimeoutWorker(io) {
  let isRunning = false;

  const intervalId = setInterval(async () => {
    if (isRunning) return;

    isRunning = true;

    try {
      await recoverStaleReassigningRequests();

      // 1. Process expired assignments that exceeded acceptance deadline
      const expiredRequests = await ServiceRequest.find({
        status: "assigned",
        acceptanceDeadline: { $lte: new Date() },
      })
        .select("_id assignedTechnician")
        .limit(10);

      for (const candidate of expiredRequests) {
        await processOneExpiredAssignment(candidate, io);
      }

      // 2. Automatically dispatch any requests currently unassigned or pending
      await autoDispatchUnassignedRequests(io);
    } catch (error) {
      console.error("Assignment timeout worker error:", error.message);
    } finally {
      isRunning = false;
    }
  }, 2000); // Check every 2 seconds for responsive reassignment & auto-matching

  return () => clearInterval(intervalId);
}
