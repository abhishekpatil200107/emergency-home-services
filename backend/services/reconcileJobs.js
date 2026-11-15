import mongoose from "mongoose";
import Technician from "../models/Technician.js";
import ServiceRequest from "../models/ServiceRequest.js";

/**
 * Self-healing active job reconciliation.
 * Releases any technician whose assigned activeJob is completed, cancelled, unassigned,
 * missing, or expired.
 */
export async function reconcileTechnicianAvailability() {
  try {
    const busyTechnicians = await Technician.find({
      activeJob: { $ne: null },
    });

    for (const tech of busyTechnicians) {
      const activeJob = await ServiceRequest.findById(tech.activeJob);

      const isActive =
        activeJob &&
        ["assigned", "accepted", "on_the_way", "in_progress"].includes(
          activeJob.status
        );

      const isExpiredAssigned =
        activeJob?.status === "assigned" &&
        activeJob.acceptanceDeadline &&
        new Date(activeJob.acceptanceDeadline) < new Date();

      if (!isActive || isExpiredAssigned) {
        await Technician.findByIdAndUpdate(tech._id, {
          $set: {
            activeJob: null,
            availability: "available",
          },
        });
        console.log(
          `[Self-Healing] Released technician #${tech._id.toString().slice(-6)}: stale job status was '${activeJob?.status || "missing"}'`
        );
      }
    }
  } catch (err) {
    console.error("Reconciliation error:", err.message);
  }
}

