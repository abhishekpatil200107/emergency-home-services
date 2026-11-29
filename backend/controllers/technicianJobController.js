import ServiceRequest from "../models/ServiceRequest.js";
import Technician from "../models/Technician.js";
import { logSystemEvent } from "../services/auditLogger.js";
import {
  autoDispatchTechnician,
  calculateDistanceAndETA,
} from "../services/dispatchEngine.js";
import { createNotification } from "./notificationController.js";

// Get jobs assigned to the logged-in technician
export const getMyAssignedJobs = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const jobs = await ServiceRequest.find({
      assignedTechnician: technician._id,
      status: {
        $in: ["assigned", "accepted", "on_the_way", "in_progress", "completed"],
      },
    })
      .populate("customer", "name email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("Get technician jobs error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch technician jobs.",
    });
  }
};

// Accept an assigned emergency job within time deadline
export const acceptJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const now = new Date();

    const existingJob = await ServiceRequest.findOne({
      _id: req.params.id,
      assignedTechnician: technician._id,
      status: "assigned",
    });

    if (!existingJob) {
      return res.status(400).json({
        success: false,
        message:
          "This job may have expired, been reassigned, or already been accepted. Refresh your jobs list.",
      });
    }

    const responseDurationSeconds = Math.max(
      1,
      Math.round((now.getTime() - new Date(existingJob.createdAt).getTime()) / 1000)
    );

    const job = await ServiceRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        assignedTechnician: technician._id,
        status: "assigned",
      },
      {
        $set: {
          status: "accepted",
          acceptedAt: now,
          acceptanceDeadline: null,
          responseDurationSeconds,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("customer", "name email phone");

    if (!job) {
      return res.status(400).json({
        success: false,
        message: "Job is no longer available to accept.",
      });
    }

    await Technician.findOneAndUpdate(
      {
        _id: technician._id,
        activeJob: job._id,
        availability: "busy",
      },
      {
        $inc: { totalJobs: 1 },
      }
    );

    // Record system log & status change log
    await logSystemEvent({
      eventType: "ACCEPTANCE",
      requestId: job._id,
      technicianId: technician._id,
      customerId: job.customer?._id || job.customer,
      serviceType: job.serviceType,
      previousStatus: "assigned",
      newStatus: "accepted",
      responseTimeSeconds: responseDurationSeconds,
      details: `Technician ${req.user.name} accepted emergency job #${job._id.toString().slice(-6)} in ${responseDurationSeconds} seconds`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`request:${job._id}`).emit("request:updated", job);
      io.to(`user:${job.customer?._id || job.customer}`).emit("customer:request:updated", job);
      io.to("admin_room").emit("admin:request:updated", job);
    }

    // Send Service Request Accepted notification ONLY
    const customerId = job.customer?._id || job.customer;
    if (customerId) {
      await createNotification({
        recipient: customerId,
        title: "Service Request Accepted",
        desc: `Specialist ${req.user.name} has accepted your ${job.serviceType?.replaceAll("_", " ")} emergency call and is on the way (ETA: ~${job.estimatedArrivalMinutes || 15} mins).`,
        type: "dispatch",
        link: `/request/${job._id}`,
        io,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Job accepted successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Accept job error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to accept this job.",
    });
  }
};

// Start journey / On the way to customer
export const startTripJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const job = await ServiceRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        assignedTechnician: technician._id,
        status: "accepted",
      },
      {
        $set: {
          status: "on_the_way",
        },
      },
      { new: true, runValidators: true }
    ).populate("customer", "name email phone");

    if (!job) {
      return res.status(400).json({
        success: false,
        message: "Job must be in accepted status before marking on the way.",
      });
    }

    // Record system log & status change log
    await logSystemEvent({
      eventType: "STATUS_CHANGE",
      requestId: job._id,
      technicianId: technician._id,
      customerId: job.customer?._id || job.customer,
      serviceType: job.serviceType,
      previousStatus: "accepted",
      newStatus: "on_the_way",
      details: `Technician started journey and is en route to customer location`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`request:${job._id}`).emit("request:updated", job);
      io.to(`user:${job.customer?._id || job.customer}`).emit("customer:request:updated", job);
      io.to("admin_room").emit("admin:request:updated", job);
    }

    return res.status(200).json({
      success: true,
      message: "Status updated: Technician is on the way.",
      data: job,
    });
  } catch (error) {
    console.error("Start trip error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update trip status.",
    });
  }
};

// Arrived & Start service work
export const startJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const job = await ServiceRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        assignedTechnician: technician._id,
        status: { $in: ["accepted", "on_the_way"] },
      },
      {
        $set: {
          status: "in_progress",
          startedAt: new Date(),
        },
      },
      { new: true, runValidators: true }
    ).populate("customer", "name email phone");

    if (!job) {
      return res.status(400).json({
        success: false,
        message: "Job must be accepted or en route before service can start.",
      });
    }

    // Record system log & status change log
    await logSystemEvent({
      eventType: "STATUS_CHANGE",
      requestId: job._id,
      technicianId: technician._id,
      customerId: job.customer?._id || job.customer,
      serviceType: job.serviceType,
      previousStatus: "on_the_way",
      newStatus: "in_progress",
      details: `Technician arrived on-site and commenced emergency service repair`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`request:${job._id}`).emit("request:updated", job);
      io.to(`user:${job.customer?._id || job.customer}`).emit("customer:request:updated", job);
      io.to("admin_room").emit("admin:request:updated", job);
    }

    return res.status(200).json({
      success: true,
      message: "Service started successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Start job error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to start this service.",
    });
  }
};

// Complete the service
export const completeJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const now = new Date();
    const existing = await ServiceRequest.findOne({
      _id: req.params.id,
      assignedTechnician: technician._id,
      status: "in_progress",
    });

    if (!existing) {
      return res.status(400).json({
        success: false,
        message: "Job must be in progress before it can be completed.",
      });
    }

    const startTime = existing.startedAt || existing.acceptedAt || existing.createdAt;
    const completionDurationMinutes = Math.max(
      1,
      Math.round((now.getTime() - new Date(startTime).getTime()) / (1000 * 60))
    );

    const job = await ServiceRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        assignedTechnician: technician._id,
        status: "in_progress",
      },
      {
        $set: {
          status: "completed",
          completedAt: now,
          completionDurationMinutes,
        },
      },
      { new: true, runValidators: true }
    ).populate("customer", "name email phone");

    // Release technician back to available
    await Technician.findOneAndUpdate(
      {
        _id: technician._id,
        activeJob: job._id,
      },
      {
        $set: {
          availability: "available",
          activeJob: null,
        },
        $inc: {
          completedJobs: 1,
        },
      }
    );

    // Record system log & status change log
    await logSystemEvent({
      eventType: "COMPLETION",
      requestId: job._id,
      technicianId: technician._id,
      customerId: job.customer?._id || job.customer,
      serviceType: job.serviceType,
      previousStatus: "in_progress",
      newStatus: "completed",
      completionTimeMinutes: completionDurationMinutes,
      details: `Emergency service successfully completed in ${completionDurationMinutes} minutes`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`request:${job._id}`).emit("request:updated", job);
      io.to(`user:${job.customer?._id || job.customer}`).emit("customer:request:updated", job);
      io.to("admin_room").emit("admin:request:updated", job);
    }

    return res.status(200).json({
      success: true,
      message: "Emergency service completed successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Complete job error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to complete this service.",
    });
  }
};

// Decline an assigned emergency job to trigger immediate reassignment
export const declineJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const existingJob = await ServiceRequest.findOne({
      _id: req.params.id,
      assignedTechnician: technician._id,
      status: "assigned",
    });

    if (!existingJob) {
      return res.status(400).json({
        success: false,
        message:
          "This job cannot be declined because it is not currently assigned to you or has already progressed.",
      });
    }

    // Free the technician back to available
    await Technician.findOneAndUpdate(
      { _id: technician._id },
      {
        $set: {
          availability: "available",
          activeJob: null,
        },
      }
    );

    // Reassign immediately using autoDispatchTechnician, excluding this declining technician
    const reassigned = await autoDispatchTechnician(
      existingJob._id,
      existingJob.serviceType,
      existingJob.location,
      [technician._id]
    );

    let updatedJob;
    if (reassigned) {
      updatedJob = await ServiceRequest.findByIdAndUpdate(
        existingJob._id,
        {
          $set: {
            assignedTechnician: reassigned.technician._id,
            status: "assigned",
            assignedAt: new Date(),
            acceptanceDeadline: new Date(Date.now() + 30 * 1000),
            distanceKm: reassigned.distanceKm,
            estimatedArrivalMinutes: reassigned.estimatedArrivalMinutes,
          },
        },
        { new: true }
      )
        .populate("customer", "name email phone")
        .populate({
          path: "assignedTechnician",
          populate: { path: "user", select: "name phone" },
        });

      await logSystemEvent({
        eventType: "REASSIGNMENT",
        requestId: existingJob._id,
        technicianId: technician._id,
        customerId: existingJob.customer?._id || existingJob.customer,
        serviceType: existingJob.serviceType,
        previousStatus: "assigned",
        newStatus: "assigned",
        details: `Technician ${req.user.name} passed/declined dispatch. Auto-reassigned to next nearest unit #${reassigned.technician._id.toString().slice(-6)}`,
      });
    } else {
      updatedJob = await ServiceRequest.findByIdAndUpdate(
        existingJob._id,
        {
          $set: {
            assignedTechnician: null,
            status: "pending",
            acceptanceDeadline: null,
          },
        },
        { new: true }
      ).populate("customer", "name email phone");

      await logSystemEvent({
        eventType: "REASSIGNMENT",
        requestId: existingJob._id,
        technicianId: technician._id,
        customerId: existingJob.customer?._id || existingJob.customer,
        serviceType: existingJob.serviceType,
        previousStatus: "assigned",
        newStatus: "pending",
        details: `Technician ${req.user.name} declined dispatch. Queued for next available specialist.`,
      });
    }

    const io = req.app.get("io");
    if (io) {
      io.to(`request:${existingJob._id}`).emit("request:updated", updatedJob);
      io.to(`user:${existingJob.customer?._id || existingJob.customer}`).emit(
        "customer:request:updated",
        updatedJob
      );
      io.to("admin_room").emit("admin:request:updated", updatedJob);
      if (reassigned && reassigned.technician.user) {
        const nextUserId =
          reassigned.technician.user._id || reassigned.technician.user;
        io.to(`technician:${nextUserId}`).emit("technician:new_job", updatedJob);
      }
    }

    return res.status(200).json({
      success: true,
      message: reassigned
        ? "Job declined. Instantly auto-reassigned to the next available specialist."
        : "Job declined and returned to emergency dispatch queue.",
      data: updatedJob,
    });
  } catch (error) {
    console.error("Decline job error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to decline dispatch.",
    });
  }
};

// Get pending / unassigned / timed-out requests matching technician trade skills
export const getPendingRequests = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const ignored = Array.isArray(technician.ignoredRequests)
      ? technician.ignoredRequests
      : [];

    // Query all requests matching the technician's trade skills
    // that are open, pending, or assigned (waiting for response)
    // but not currently assigned to this technician (which appear in their active jobs)
    // and not in their ignored/deleted list
    const pendingRequests = await ServiceRequest.find({
      serviceType: { $in: technician.skills },
      status: { $in: ["pending", "unassigned", "reassigning", "assigned"] },
      assignedTechnician: { $ne: technician._id },
      _id: { $nin: ignored },
    })
      .populate("customer", "name email phone address")
      .sort({ createdAt: -1 })
      .limit(30);

    return res.status(200).json({
      success: true,
      count: pendingRequests.length,
      data: pendingRequests,
      ignoredCount: ignored.length,
    });
  } catch (error) {
    console.error("Get pending requests error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch pending requests.",
    });
  }
};

// Dismiss / Delete a request from this technician's list
export const dismissPendingJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const jobId = req.params.id;

    await Technician.findByIdAndUpdate(technician._id, {
      $addToSet: { ignoredRequests: jobId },
    });

    return res.status(200).json({
      success: true,
      message: "Request deleted from your list.",
      jobId,
    });
  } catch (error) {
    console.error("Dismiss pending job error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete request from list.",
    });
  }
};

// Restore all dismissed requests for this technician
export const restoreDismissedJobs = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    await Technician.findByIdAndUpdate(technician._id, {
      $set: { ignoredRequests: [] },
    });

    return res.status(200).json({
      success: true,
      message: "Dismissed requests restored to pending list.",
    });
  } catch (error) {
    console.error("Restore dismissed jobs error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to restore dismissed requests.",
    });
  }
};

// Claim and accept a pending / unassigned / timed-out request
export const claimPendingJob = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    const existingJob = await ServiceRequest.findOne({
      _id: req.params.id,
      serviceType: { $in: technician.skills },
      $or: [
        { status: { $in: ["pending", "unassigned", "reassigning"] } },
        {
          status: "assigned",
          acceptanceDeadline: { $lte: new Date() },
        },
        {
          status: "assigned",
          assignedTechnician: technician._id,
        },
      ],
    });

    if (!existingJob) {
      return res.status(400).json({
        success: false,
        message:
          "This request is no longer available or has already been accepted by another specialist.",
      });
    }

    const now = new Date();
    const responseDurationSeconds = Math.max(
      1,
      Math.round((now.getTime() - new Date(existingJob.createdAt).getTime()) / 1000)
    );

    const { distanceKm, estimatedArrivalMinutes } = calculateDistanceAndETA(
      technician.location?.coordinates,
      existingJob.location?.coordinates
    );

    const job = await ServiceRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        $or: [
          { status: { $in: ["pending", "unassigned", "reassigning"] } },
          {
            status: "assigned",
            acceptanceDeadline: { $lte: new Date() },
          },
          {
            status: "assigned",
            assignedTechnician: technician._id,
          },
        ],
      },
      {
        $set: {
          status: "accepted",
          assignedTechnician: technician._id,
          assignedAt: now,
          acceptedAt: now,
          acceptanceDeadline: null,
          distanceKm,
          estimatedArrivalMinutes,
          responseDurationSeconds,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("customer", "name email phone address");

    if (!job) {
      return res.status(400).json({
        success: false,
        message: "This job was just claimed by another specialist.",
      });
    }

    await Technician.findByIdAndUpdate(technician._id, {
      activeJob: job._id,
      availability: "busy",
      $inc: { totalJobs: 1 },
      $pull: { ignoredRequests: job._id },
    });

    await logSystemEvent({
      eventType: "ACCEPTANCE",
      requestId: job._id,
      technicianId: technician._id,
      customerId: job.customer?._id || job.customer,
      serviceType: job.serviceType,
      previousStatus: existingJob.status,
      newStatus: "accepted",
      responseTimeSeconds: responseDurationSeconds,
      details: `Technician ${req.user.name} claimed request #${job._id.toString().slice(-6)}`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to(`request:${job._id}`).emit("request:updated", job);
      io.to(`user:${job.customer?._id || job.customer}`).emit(
        "customer:request:updated",
        job
      );
      io.to("admin_room").emit("admin:request:updated", job);
      io.emit("request:claimed", {
        requestId: job._id,
        technicianId: technician._id,
      });
    }

    const customerId = job.customer?._id || job.customer;
    if (customerId) {
      await createNotification({
        recipient: customerId,
        title: "Service Request Accepted",
        desc: `Specialist ${req.user.name} has claimed your ${job.serviceType?.replaceAll("_", " ")} request and is on the way (ETA: ~${job.estimatedArrivalMinutes || 15} mins).`,
        type: "dispatch",
        link: `/request/${job._id}`,
        io,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Job accepted successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Claim pending job error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to claim this job.",
    });
  }
};
