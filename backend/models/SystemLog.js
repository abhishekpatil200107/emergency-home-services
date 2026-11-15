import mongoose from "mongoose";

const systemLogSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },

    eventType: {
      type: String,
      enum: [
        "REQUEST_CREATED",
        "ASSIGNMENT",
        "ACCEPTANCE",
        "STATUS_CHANGE",
        "TIMEOUT_REASSIGNMENT",
        "COMPLETION",
        "CANCELLATION",
        "FEEDBACK_SUBMITTED",
        "AVAILABILITY_CHANGED",
      ],
      required: true,
      index: true,
    },

    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRequest",
      default: null,
      index: true,
    },

    technicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Technician",
      default: null,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    serviceType: {
      type: String,
      default: null,
    },

    previousStatus: {
      type: String,
      default: null,
    },

    newStatus: {
      type: String,
      default: null,
    },

    responseTimeSeconds: {
      type: Number,
      default: null,
    },

    completionTimeMinutes: {
      type: Number,
      default: null,
    },

    details: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

systemLogSchema.index({ timestamp: -1 });

const SystemLog = mongoose.model("SystemLog", systemLogSchema);

export default SystemLog;

