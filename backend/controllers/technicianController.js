import mongoose from "mongoose";
import Technician from "../models/Technician.js";
import User from "../models/User.js";
import ServiceRequest from "../models/ServiceRequest.js";

// Get the logged-in technician's profile
export const getMyTechnicianProfile = async (req, res) => {
  try {
    const technician = await Technician.findOne({
      user: req.user._id,
    }).populate("user", "name email phone");

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    return res.status(200).json({
      success: true,
      technician,
    });
  } catch (error) {
    console.error("Technician profile error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve technician profile.",
    });
  }
};

// Update technician online/offline availability
export const updateAvailability = async (req, res) => {
  try {
    const { availability } = req.body;

    if (!["available", "offline"].includes(availability)) {
      return res.status(400).json({
        success: false,
        message: "Availability must be available or offline.",
      });
    }

    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    if (!technician.isApproved) {
      return res.status(403).json({
        success: false,
        message: "Your technician account has not been approved.",
      });
    }

    if (availability === "offline" && technician.activeJob) {
      return res.status(409).json({
        success: false,
        message: "Complete your active job before going offline.",
      });
    }

    if (availability === "available") {
      if (technician.activeJob) {
        return res.status(409).json({
          success: false,
          message: "Complete your active job before becoming available.",
        });
      }

      // Automatically refresh location timestamp if technician has coordinates
      const coords = technician.location?.coordinates;
      if (Array.isArray(coords) && (coords[0] !== 0 || coords[1] !== 0)) {
        technician.locationUpdatedAt = new Date();
      } else if (!technician.locationUpdatedAt) {
        return res.status(400).json({
          success: false,
          message: "Please share your GPS location first before going online.",
        });
      }
    }

    technician.availability = availability;
    await technician.save();

    const io = req.app.get("io");
    if (io) {
      io.to("admin_room").emit("technician:status_changed", {
        technicianId: technician._id,
        availability: technician.availability,
        location: technician.location,
        locationUpdatedAt: technician.locationUpdatedAt,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Technician is now ${availability}.`,
      availability: technician.availability,
    });
  } catch (error) {
    console.error("Availability update error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update technician availability.",
    });
  }
};

// Update GPS coordinates using latitude and longitude
export const updateLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide valid numeric latitude and longitude.",
      });
    }

    const technician = await Technician.findOne({
      user: req.user._id,
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician profile not found.",
      });
    }

    if (!technician.isApproved) {
      return res.status(403).json({
        success: false,
        message: "Your technician account has not been approved.",
      });
    }

    technician.location = {
      type: "Point",
      coordinates: [longitude, latitude],
    };

    technician.locationUpdatedAt = new Date();
    await technician.save();

    const io = req.app.get("io");

    // 1. Broadcast to active job room for customer tracking
    if (io && technician.activeJob) {
      const serviceRequest = await ServiceRequest.findOne({
        _id: technician.activeJob,
        assignedTechnician: technician._id,
        status: { $in: ["assigned", "accepted", "on_the_way", "in_progress"] },
      }).select("_id");

      if (serviceRequest) {
        io.to(`request:${serviceRequest._id.toString()}`).emit(
          "technician:location",
          {
            requestId: serviceRequest._id.toString(),
            latitude,
            longitude,
            updatedAt: technician.locationUpdatedAt,
          }
        );
      }
    }

    // 2. Broadcast to admin live dashboard
    if (io) {
      io.to("admin_room").emit("technician:location", {
        technicianId: technician._id.toString(),
        latitude,
        longitude,
        updatedAt: technician.locationUpdatedAt,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Technician location updated.",
      location: {
        latitude,
        longitude,
        updatedAt: technician.locationUpdatedAt,
      },
    });
  } catch (error) {
    console.error("Location update error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update technician location.",
    });
  }
};

// Admin: create a technician account and profile
export const createTechnician = async (req, res) => {
  let createdUser = null;

  try {
    const { name, email, password, phone, skills } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      password.length < 8 ||
      !Array.isArray(skills) ||
      skills.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, email, password (minimum 8 characters), and at least one skill are required.",
      });
    }

    const allowedSkills = [
      "plumbing",
      "electrical",
      "ac_repair",
      "appliance_repair",
    ];

    const uniqueSkills = [...new Set(skills)];

    if (!uniqueSkills.every((skill) => allowedSkills.includes(skill))) {
      return res.status(400).json({
        success: false,
        message: "One or more technician skills are invalid.",
        allowedSkills,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: typeof phone === "string" ? phone.trim() : "",
      role: "technician",
      isActive: true,
    });

    const technician = await Technician.create({
      user: createdUser._id,
      skills: uniqueSkills,
      isApproved: false,
      availability: "offline",
    });

    return res.status(201).json({
      success: true,
      message:
        "Technician account created. Admin approval is required before going online.",
      technician: {
        id: technician._id,
        userId: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        skills: technician.skills,
        isApproved: technician.isApproved,
        availability: technician.availability,
      },
    });
  } catch (error) {
    if (createdUser?._id) {
      await User.deleteOne({ _id: createdUser._id }).catch(() => {});
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Technician creation error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not create technician account.",
    });
  }
};

// Admin: list technicians
export const getAllTechnicians = async (req, res) => {
  try {
    const technicians = await Technician.find()
      .populate("user", "name email phone isActive")
      .populate({
        path: "activeJob",
        select: "serviceType status urgency address",
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: technicians.length,
      technicians,
    });
  } catch (error) {
    console.error("Technician listing error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve technicians.",
    });
  }
};

// Admin: approve or toggle approval for a technician
export const approveTechnician = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const technician = await Technician.findById(req.params.id).populate(
      "user",
      "name email phone"
    );

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician not found.",
      });
    }

    technician.isApproved = !technician.isApproved;
    if (!technician.isApproved && technician.availability === "available") {
      technician.availability = "offline";
    }

    await technician.save();

    return res.status(200).json({
      success: true,
      message: technician.isApproved
        ? "Technician approved successfully."
        : "Technician approval revoked.",
      technician,
    });
  } catch (error) {
    console.error("Technician approval error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update technician approval.",
    });
  }
};
