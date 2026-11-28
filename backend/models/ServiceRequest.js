import mongoose from "mongoose";

const serviceRequestSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    serviceType: {
      type: String,
      enum: [
        "plumbing",
        "electrical",
        "ac_repair",
        "appliance_repair",
      ],
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    imageUrl: {
      type: String,
      default: null,
    },

    urgency: {
      type: String,
      enum: ["emergency", "high", "normal"],
      default: "emergency",
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator(value) {
            return (
              value.length === 2 &&
              value.every(Number.isFinite) &&
              value[0] >= -180 &&
              value[0] <= 180 &&
              value[1] >= -90 &&
              value[1] <= 90
            );
          },
          message: "Provide valid longitude and latitude coordinates.",
        },
      },
    },

    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "assigned",
        "reassigning",
        "accepted",
        "on_the_way",
        "in_progress",
        "completed",
        "cancelled",
        "unassigned",
      ],
      default: "pending",
      index: true,
    },

    assignedTechnician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Technician",
      default: null,
      index: true,
    },

    assignedAt: {
      type: Date,
      default: null,
    },

    // Deadline by which the assigned technician must accept the job
    acceptanceDeadline: {
      type: Date,
      default: null,
      index: true,
    },

    acceptedAt: {
      type: Date,
      default: null,
    },

    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    distanceKm: {
      type: Number,
      default: null,
      min: 0,
    },

    estimatedArrivalMinutes: {
      type: Number,
      default: null,
      min: 0,
    },

    responseDurationSeconds: {
      type: Number,
      default: null,
    },

    completionDurationMinutes: {
      type: Number,
      default: null,
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },

    feedback: {
      type: String,
      default: null,
      maxlength: 500,
    },

    dispatchAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    previousTechnicians: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Technician",
        },
      ],
      default: [],
    },

    cancellationReason: {
      type: String,
      default: null,
      maxlength: 500,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelledBy: {
      type: String,
      default: null,
    },

    statusLogs: [
      {
        status: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        note: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

serviceRequestSchema.index({ location: "2dsphere" });

const ServiceRequest = mongoose.model(
  "ServiceRequest",
  serviceRequestSchema
);

export default ServiceRequest;
