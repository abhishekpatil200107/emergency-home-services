import SystemLog from "../models/SystemLog.js";
import ServiceRequest from "../models/ServiceRequest.js";

/**
 * Audit Logger: Persists system dispatch events, timestamps, and status logs.
 */
export async function logSystemEvent({
  eventType,
  requestId = null,
  technicianId = null,
  customerId = null,
  serviceType = null,
  previousStatus = null,
  newStatus = null,
  responseTimeSeconds = null,
  completionTimeMinutes = null,
  details,
}) {
  try {
    // 1. Create independent SystemLog audit record
    await SystemLog.create({
      eventType,
      requestId,
      technicianId,
      customerId,
      serviceType,
      previousStatus,
      newStatus,
      responseTimeSeconds,
      completionTimeMinutes,
      details,
      timestamp: new Date(),
    });

    // 2. Append to ServiceRequest statusLogs array if requestId is present
    if (requestId && newStatus) {
      await ServiceRequest.findByIdAndUpdate(requestId, {
        $push: {
          statusLogs: {
            status: newStatus,
            timestamp: new Date(),
            note: details,
          },
        },
      });
    }
  } catch (err) {
    console.error("[AuditLogger] Error writing system log:", err.message);
  }
}

