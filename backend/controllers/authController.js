import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Technician from "../models/Technician.js";

const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret === "replace_with_a_long_random_secret") {
    throw new Error("A secure JWT_SECRET must be configured.");
  }

  return jwt.sign(
    { userId: userId.toString() },
    secret,
    {
      expiresIn: "7d",
      algorithm: "HS256",
    }
  );
};

// Register a new customer
export const register = async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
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

    // Public registration can only create customer accounts
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone,
      address,
      role: "customer",
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
      },
    });
  } catch (error) {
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

    console.error("Registration error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
};

// Register a technician who must be approved by an admin
export const registerTechnician = async (req, res) => {
  let createdUser = null;

  try {
    const { name, email, password, phone, skills } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !password ||
      !Array.isArray(skills) ||
      skills.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and service skills are required.",
      });
    }

    const allowedSkills = [
      "plumbing",
      "electrical",
      "ac_repair",
      "appliance_repair",
    ];

    const invalidSkills = skills.some(
      (skill) => !allowedSkills.includes(skill)
    );

    if (invalidSkills) {
      return res.status(400).json({
        success: false,
        message: "One or more service skills are invalid.",
      });
    }

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password must contain 8 to 128 characters.",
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
      phone: phone?.trim() || "",
      role: "technician",
    });

    try {
      await Technician.create({
        user: createdUser._id,
        skills: [...new Set(skills)],
        availability: "offline",
        isApproved: false,
      });
    } catch (profileError) {
      await User.deleteOne({ _id: createdUser._id });
      createdUser = null;
      throw profileError;
    }

    return res.status(201).json({
      success: true,
      message:
        "Technician registration successful. Please wait for admin approval before going online.",
      approvalStatus: "pending",
      user: {
        id: createdUser._id,
        name: createdUser.name,
        email: createdUser.email,
        role: createdUser.role,
        phone: createdUser.phone,
      },
    });
  } catch (error) {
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

    console.error("Technician registration error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Technician registration failed. Please try again.",
    });
  }
};

// Log in an existing user (customer, technician, or admin)
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated.",
      });
    }

    const token = generateToken(user._id);

    let technicianData = null;

    if (user.role === "technician") {
      const technician = await Technician.findOne({
        user: user._id,
      });

      if (!technician) {
        return res.status(403).json({
          success: false,
          message:
            "Technician profile not found. Please contact the administrator.",
        });
      }

      technicianData = {
        technicianId: technician._id,
        isApproved: technician.isApproved,
        approvalStatus: technician.isApproved ? "approved" : "pending",
        availability: technician.availability,
        skills: technician.skills,
        averageRating: technician.averageRating,
        totalJobs: technician.totalJobs,
        completedJobs: technician.completedJobs,
      };
    }

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        ...(technicianData || {}),
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

// Retrieve the authenticated user's profile
export const getMe = async (req, res) => {
  try {
    let technicianData = null;

    if (req.user.role === "technician") {
      const technician = await Technician.findOne({ user: req.user._id });
      if (technician) {
        technicianData = {
          technicianId: technician._id,
          skills: technician.skills,
          availability: technician.availability,
          isApproved: technician.isApproved,
          averageRating: technician.averageRating,
          completedJobs: technician.completedJobs,
          totalJobs: technician.totalJobs,
          location: technician.location,
        };
      }
    }

    return res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        phone: req.user.phone,
        address: req.user.address,
        ...(technicianData || {}),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user profile.",
    });
  }
};

// Profile Management: Update user profile information
export const updateProfile = async (req, res) => {
  try {
    const { name, phone, address, skills } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }
    if (typeof phone === "string") {
      user.phone = phone.trim();
    }
    if (typeof address === "string") {
      user.address = address.trim();
    }

    await user.save();

    let updatedSkills = null;
    if (user.role === "technician" && Array.isArray(skills) && skills.length > 0) {
      const allowedSkills = [
        "plumbing",
        "electrical",
        "ac_repair",
        "appliance_repair",
      ];
      const validSkills = skills.filter((s) => allowedSkills.includes(s));
      if (validSkills.length > 0) {
        const tech = await Technician.findOneAndUpdate(
          { user: user._id },
          { $set: { skills: [...new Set(validSkills)] } },
          { new: true }
        );
        updatedSkills = tech?.skills;
      }
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        ...(updatedSkills ? { skills: updatedSkills } : {}),
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
};

// Profile Management: Change password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long.",
      });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Incorrect current password.",
      });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to change password.",
    });
  }
};
