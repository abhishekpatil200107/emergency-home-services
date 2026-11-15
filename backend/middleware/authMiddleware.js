import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Technician from "../models/Technician.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured.");

      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured.",
      });
    }

    // Verify the signature and reject expired or invalid tokens.
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    // Ensure the token contains a valid MongoDB user ID.
    if (
      !decoded ||
      typeof decoded.userId !== "string" ||
      !mongoose.Types.ObjectId.isValid(decoded.userId)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Always retrieve the current user and role from the database.
    const user = await User.findById(decoded.userId).select("-password");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account not found or deactivated. Please log in again.",
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token. Please log in again.",
      });
    }

    console.error("Authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication could not be completed.",
    });
  }
};

export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this resource.",
      });
    }

    return next();
  };
};

// Require admin approval before a technician can use technician features.
export const requireApprovedTechnician = async (req, res, next) => {
  try {
    if (req.user?.role !== "technician") {
      return res.status(403).json({
        success: false,
        message: "This endpoint is only available to technicians.",
      });
    }

    const technician = await Technician.findOne({
      user: req.user._id,
    }).select("isApproved");

    if (!technician) {
      return res.status(403).json({
        success: false,
        message: "Technician profile not found. Please contact the administrator.",
      });
    }

    if (!technician.isApproved) {
      return res.status(403).json({
        success: false,
        approvalStatus: "pending",
        message: "Your technician account is awaiting admin approval.",
      });
    }

    req.technician = technician;
    return next();
  } catch (error) {
    console.error("Technician approval check failed:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify technician approval.",
    });
  }
};
