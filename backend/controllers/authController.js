import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import Technician from "../models/Technician.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || "");

export const generateToken = (userId) => {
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

// Google Sign-In / Sign-Up
export const googleAuth = async (req, res) => {
  try {
    const { credential, access_token, role, profile } = req.body;

    let email = "";
    let name = "";
    let picture = "";
    let googleId = "";

    if (access_token) {
      try {
        const userInfoRes = await fetch(
          "https://www.googleapis.com/oauth2/v3/userinfo",
          {
            headers: { Authorization: `Bearer ${access_token}` },
          }
        );
        if (userInfoRes.ok) {
          const data = await userInfoRes.json();
          email = data.email;
          name = data.name || data.given_name || "Google User";
          picture = data.picture || "";
          googleId = data.sub || "";
        } else {
          return res.status(400).json({
            success: false,
            message: "Unable to retrieve Google profile with the provided access token.",
          });
        }
      } catch (tokenErr) {
        return res.status(500).json({
          success: false,
          message: "Failed to verify token with Google servers.",
        });
      }
    } else if (credential) {
      try {
        if (process.env.GOOGLE_CLIENT_ID) {
          const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
          });
          const payload = ticket.getPayload();
          email = payload.email;
          name = payload.name || payload.given_name || "Google User";
          picture = payload.picture || "";
          googleId = payload.sub;
        } else {
          const decoded = jwt.decode(credential);
          if (decoded && decoded.email) {
            email = decoded.email;
            name = decoded.name || decoded.given_name || "Google User";
            picture = decoded.picture || "";
            googleId = decoded.sub || "";
          }
        }
      } catch (verifyErr) {
        const decoded = jwt.decode(credential);
        if (decoded && decoded.email) {
          email = decoded.email;
          name = decoded.name || decoded.given_name || "Google User";
          picture = decoded.picture || "";
          googleId = decoded.sub || "";
        } else {
          return res.status(400).json({
            success: false,
            message: "Invalid Google credential.",
          });
        }
      }
    } else if (profile && profile.email) {
      email = profile.email;
      name = profile.name || "Google User";
      picture = profile.picture || "";
      googleId = profile.id || profile.sub || "";
    } else {
      return res.status(400).json({
        success: false,
        message: "Google authentication token or profile is required.",
      });
    }

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "No email associated with this Google account.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    let user = await User.findOne({
      $or: [
        { email: normalizedEmail },
        ...(googleId ? [{ googleId }] : []),
      ],
    });

    let isNewUser = false;

    if (user) {
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: "Your account has been deactivated. Please contact support.",
        });
      }

      let shouldSave = false;
      if (!user.googleId && googleId) {
        user.googleId = googleId;
        shouldSave = true;
      }
      if (!user.avatar && picture) {
        user.avatar = picture;
        shouldSave = true;
      }
      if (shouldSave) {
        await user.save();
      }
    } else {
      isNewUser = true;
      const targetRole = role === "technician" ? "technician" : "customer";

      user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        authProvider: "google",
        googleId: googleId || null,
        avatar: picture || "",
        role: targetRole,
        isActive: true,
      });

      if (targetRole === "technician") {
        await Technician.create({
          user: user._id,
          skills: ["plumbing"],
          isApproved: false,
          availability: "offline",
        });
      }
    }

    const token = generateToken(user._id);

    let technicianData = null;
    if (user.role === "technician") {
      const tech = await Technician.findOne({ user: user._id });
      if (tech) {
        technicianData = {
          technicianId: tech._id,
          isApproved: tech.isApproved,
          approvalStatus: tech.isApproved ? "approved" : "pending",
          availability: tech.availability,
          skills: tech.skills,
          averageRating: tech.averageRating,
          totalJobs: tech.totalJobs,
          completedJobs: tech.completedJobs,
        };
      }
    }

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      message: isNewUser
        ? "Welcome! Your account has been created with Google."
        : "Google authentication successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        address: user.address || "",
        avatar: user.avatar || "",
        authProvider: user.authProvider || "google",
        ...(technicianData || {}),
      },
    });
  } catch (error) {
    console.error("Google auth error:", error);
    return res.status(500).json({
      success: false,
      message: "Google authentication failed. Please try again.",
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

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator profile settings are locked and cannot be modified.",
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

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator credentials are locked and cannot be changed from the user portal.",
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

// Password Recovery: Request password reset OTP
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide your registered email address.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email address.",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Administrator credentials cannot be reset via self-service. Contact platform operations.",
      });
    }

    // Generate 6-digit OTP
    const resetOtp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetPasswordToken = resetOtp;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset OTP generated successfully.",
      email: cleanEmail,
      otp: resetOtp,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request.",
    });
  }
};

// Password Recovery: Verify OTP and set new password
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, reset code (OTP), and new password are required.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({
      email: cleanEmail,
      resetPasswordExpires: { $gt: Date.now() },
    }).select("+resetPasswordToken");

    if (!user || user.resetPasswordToken !== otp.trim()) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset code (OTP). Please request a new code.",
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password has been successfully reset! You can now sign in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to reset password.",
    });
  }
};

// Admin: Get all registered users and summary counts
export const getAllUsersAdmin = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });

    const total = users.length;
    const customers = users.filter((u) => u.role === "customer").length;
    const technicians = users.filter((u) => u.role === "technician").length;
    const admins = users.filter((u) => u.role === "admin").length;

    return res.status(200).json({
      success: true,
      count: total,
      summary: {
        total,
        customers,
        technicians,
        admins,
      },
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve platform users.",
    });
  }
};

// Admin: Update user account
export const updateUserAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, role, isActive, address } = req.body;

    const user = await User.findById(id);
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
    if (typeof isActive === "boolean") {
      user.isActive = isActive;
    }
    if (["customer", "technician", "admin"].includes(role)) {
      user.role = role;
    }
    if (typeof email === "string" && email.trim()) {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== user.email) {
        const duplicate = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id },
        });
        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: "An account with this email already exists.",
          });
        }
        user.email = normalizedEmail;
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update user.",
    });
  }
};

// Admin: Delete user account
export const deleteUserAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Prevent deleting oneself
    if (String(user._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account.",
      });
    }

    // If technician, cleanup technician document as well
    if (user.role === "technician") {
      await Technician.deleteOne({ user: user._id }).catch(() => {});
    }

    await User.deleteOne({ _id: user._id });

    return res.status(200).json({
      success: true,
      message: "User account deleted successfully.",
    });
  } catch (error) {
    console.error("Delete user error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete user account.",
    });
  }
};

