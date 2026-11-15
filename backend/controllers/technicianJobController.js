import ServiceRequest from "../models/ServiceRequest.js";
import Technician from "../models/Technician.js";
import { logSystemEvent } from "../services/auditLogger.js";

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
      io.to("admin_room").emit("admin:request:updated", job);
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
