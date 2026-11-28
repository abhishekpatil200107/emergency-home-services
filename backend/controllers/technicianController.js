import mongoose from "mongoose";
import crypto from "crypto";
import Technician from "../models/Technician.js";
import User from "../models/User.js";
import ServiceRequest from "../models/ServiceRequest.js";
import { generateToken } from "./authController.js";
import { sendTechnicianInvitationEmail } from "../services/emailService.js";
import { logSystemEvent } from "../services/auditLogger.js";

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

// Admin: update technician details (user profile & technician properties)
export const updateTechnicianAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const technician = await Technician.findById(id).populate("user");
    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician not found.",
      });
    }

    const { name, email, phone, skills, isApproved, availability } = req.body;

    // Update user profile
    if (technician.user) {
      if (typeof name === "string" && name.trim()) {
        technician.user.name = name.trim();
      }
      if (typeof phone === "string") {
        technician.user.phone = phone.trim();
      }
      if (typeof email === "string" && email.trim()) {
        const normalizedEmail = email.trim().toLowerCase();
        if (normalizedEmail !== technician.user.email) {
          const duplicate = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: technician.user._id },
          });
          if (duplicate) {
            return res.status(409).json({
              success: false,
              message: "An account with this email already exists.",
            });
          }
          technician.user.email = normalizedEmail;
        }
      }
      await technician.user.save();
    }

    // Update technician profile
    if (Array.isArray(skills) && skills.length > 0) {
      const allowedSkills = ["plumbing", "electrical", "ac_repair", "appliance_repair"];
      const valid = skills.filter((s) => allowedSkills.includes(s));
      if (valid.length > 0) {
        technician.skills = [...new Set(valid)];
      }
    }

    if (typeof isApproved === "boolean") {
      technician.isApproved = isApproved;
      if (!isApproved && technician.availability === "available") {
        technician.availability = "offline";
      }
    }

    if (["offline", "available", "busy"].includes(availability)) {
      technician.availability = availability;
    }

    await technician.save();

    const updated = await Technician.findById(id)
      .populate("user", "name email phone isActive")
      .populate("activeJob", "serviceType status urgency address");

    return res.status(200).json({
      success: true,
      message: "Technician profile updated successfully.",
      technician: updated,
    });
  } catch (error) {
    console.error("Update technician error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update technician profile.",
    });
  }
};

// Admin: delete technician
export const deleteTechnicianAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const technician = await Technician.findById(id);
    if (!technician) {
      return res.status(404).json({
        success: false,
        message: "Technician not found.",
      });
    }

    const userId = technician.user;

    // Release any active job
    if (technician.activeJob) {
      await ServiceRequest.findOneAndUpdate(
        { _id: technician.activeJob, assignedTechnician: technician._id },
        { $set: { assignedTechnician: null, status: "pending" } }
      ).catch(() => {});
    }

    // Delete technician document
    await Technician.deleteOne({ _id: id });

    // Delete or clean up user account
    if (userId) {
      await User.deleteOne({ _id: userId }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: "Technician and associated user account deleted successfully.",
    });
  } catch (error) {
    console.error("Delete technician error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not delete technician.",
    });
  }
};

// Admin: Invite a new technician via email (technician sets their own password)
export const inviteTechnician = async (req, res) => {
  let createdUser = null;

  try {
    const { name, email, phone, skills, address, latitude, longitude } = req.body;

    if (!name?.trim() || !email?.trim() || !Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Technician name, valid email, and at least one skill trade are required.",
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
        message: "An account with this email already exists on the platform.",
      });
    }

    // Generate secure 48-hour invitation token
    const rawToken = crypto.randomBytes(32).toString("hex");
    const invitationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000);

    // Initial location coordinates
    let coords = [73.8567, 18.5204]; // Default Pune City Center
    if (
      typeof longitude === "number" &&
      typeof latitude === "number" &&
      Number.isFinite(longitude) &&
      Number.isFinite(latitude)
    ) {
      coords = [longitude, latitude];
    }

    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: typeof phone === "string" ? phone.trim() : "",
      address: typeof address === "string" ? address.trim() : "",
      role: "technician",
      isActive: false, // inactive until password is set by technician
      invitationToken: rawToken,
      invitationExpires,
    });

    const technician = await Technician.create({
      user: createdUser._id,
      skills: uniqueSkills,
      isApproved: true, // auto-approved once password is set
      availability: "offline",
      inviteStatus: "pending",
      inviteSentAt: new Date(),
      location: {
        type: "Point",
        coordinates: coords,
      },
    });

    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");
    const inviteLink = `${clientUrl}/technician/accept-invite?token=${rawToken}`;

    // Send invitation email through Nodemailer / Gmail SMTP
    const emailResult = await sendTechnicianInvitationEmail({
      name: createdUser.name,
      email: createdUser.email,
      skills: uniqueSkills,
      inviteLink,
    });

    await logSystemEvent({
      eventType: "ASSIGNMENT",
      technicianId: technician._id,
      details: `Admin ${req.user.name} sent Gmail invitation to ${createdUser.name} (${createdUser.email})`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to("admin_room").emit("technician:status_changed");
    }

    return res.status(201).json({
      success: true,
      message: emailResult.sent
        ? `Invitation sent successfully to ${createdUser.email} via Gmail.`
        : `Technician invited. ${emailResult.message || "Invitation link generated."}`,
      inviteLink,
      emailResult,
      technician: {
        id: technician._id,
        userId: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        phone: createdUser.phone,
        skills: technician.skills,
        isApproved: technician.isApproved,
        inviteStatus: technician.inviteStatus,
        availability: technician.availability,
      },
    });
  } catch (error) {
    if (createdUser?._id) {
      await User.deleteOne({ _id: createdUser._id }).catch(() => {});
    }
    console.error("Invite technician error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not send technician invitation. Please try again.",
    });
  }
};

// Public: Retrieve invitation details using token
export const getInviteDetails = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invitation token is required.",
      });
    }

    const user = await User.findOne({
      invitationToken: token,
      invitationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This invitation link is invalid or has expired. Please contact the administrator.",
      });
    }

    const technician = await Technician.findOne({ user: user._id });

    return res.status(200).json({
      success: true,
      data: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        skills: technician?.skills || [],
        expiresAt: user.invitationExpires,
      },
    });
  } catch (error) {
    console.error("Get invite details error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to verify invitation.",
    });
  }
};

// Public: Technician sets their password and activates account
export const acceptTechnicianInvite = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Invitation token and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const user = await User.findOne({
      invitationToken: token,
      invitationExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "This invitation link is invalid or has expired. Please request a new invitation.",
      });
    }

    // Set new password & activate account
    user.password = password;
    user.isActive = true;
    user.invitationToken = null;
    user.invitationExpires = null;
    await user.save();

    const technician = await Technician.findOneAndUpdate(
      { user: user._id },
      {
        $set: {
          inviteStatus: "accepted",
          isApproved: true,
        },
      },
      { new: true }
    );

    const jwtToken = generateToken(user._id);

    await logSystemEvent({
      eventType: "STATUS_CHANGE",
      technicianId: technician?._id,
      details: `Technician ${user.name} accepted Gmail invite and activated account.`,
    });

    const io = req.app.get("io");
    if (io) {
      io.to("admin_room").emit("technician:status_changed");
    }

    return res.status(200).json({
      success: true,
      message: "Password configured successfully! Welcome to ResQ Dispatch Operations.",
      token: jwtToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        technicianId: technician?._id,
        isApproved: technician?.isApproved,
        approvalStatus: "approved",
        availability: technician?.availability || "offline",
        skills: technician?.skills || [],
      },
    });
  } catch (error) {
    console.error("Accept technician invite error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to set password and activate account.",
    });
  }
};

// Admin: Resend invitation email to an existing pending technician
export const resendTechnicianInvite = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid technician ID.",
      });
    }

    const technician = await Technician.findById(id).populate("user");
    if (!technician || !technician.user) {
      return res.status(404).json({
        success: false,
        message: "Technician not found.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const invitationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000);

    await User.findByIdAndUpdate(technician.user._id, {
      $set: {
        invitationToken: rawToken,
        invitationExpires,
      },
    });

    technician.inviteStatus = "pending";
    technician.inviteSentAt = new Date();
    await technician.save();

    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");
    const inviteLink = `${clientUrl}/technician/accept-invite?token=${rawToken}`;

    const emailResult = await sendTechnicianInvitationEmail({
      name: technician.user.name,
      email: technician.user.email,
      skills: technician.skills,
      inviteLink,
    });

    return res.status(200).json({
      success: true,
      message: emailResult.sent
        ? `Invitation resent to ${technician.user.email} via Gmail.`
        : `New invitation generated. ${emailResult.message || ""}`,
      inviteLink,
      emailResult,
    });
  } catch (error) {
    console.error("Resend invite error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to resend technician invitation.",
    });
  }
};

