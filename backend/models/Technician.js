import mongoose from "mongoose";

const technicianSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    skills: {
      type: [
        {
          type: String,
          enum: [
            "plumbing",
            "electrical",
            "ac_repair",
            "appliance_repair",
          ],
        },
      ],
      required: true,
      validate: {
        validator: (skills) => skills.length > 0,
        message: "At least one technician skill is required.",
      },
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
        validate: {
          validator: (coordinates) =>
            coordinates.length === 2 &&
            coordinates.every(Number.isFinite) &&
            coordinates[0] >= -180 &&
            coordinates[0] <= 180 &&
            coordinates[1] >= -90 &&
            coordinates[1] <= 90,
          message: "Invalid GPS coordinates.",
        },
      },
    },

    locationUpdatedAt: {
      type: Date,
      default: null,
    },

    availability: {
      type: String,
      enum: ["offline", "available", "busy"],
      default: "offline",
    },

    activeJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRequest",
      default: null,
    },

    totalJobs: {
      type: Number,
      default: 0,
      min: 0,
    },

    completedJobs: {
      type: Number,
      default: 0,
      min: 0,
    },

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    isApproved: {
      type: Boolean,
      default: false,
    },

    inviteStatus: {
      type: String,
      enum: ["none", "pending", "accepted"],
      default: "none",
    },

    inviteSentAt: {
      type: Date,
      default: null,
    },

    ignoredRequests: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ServiceRequest",
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Enables efficient geographic queries
technicianSchema.index({ location: "2dsphere" });

const Technician = mongoose.model("Technician", technicianSchema);

export default Technician;
