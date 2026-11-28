import express from "express";
import { body, validationResult } from "express-validator";
import {
  register,
  registerTechnician,
  login,
  googleAuth,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  getAllUsersAdmin,
  updateUserAdmin,
  deleteUserAdmin,
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Please correct the submitted information.",
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    });
  }

  next();
};

const commonRegistrationValidation = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters."),

  body("email")
    .trim()
    .isEmail()
    .withMessage("Enter a valid email address."),

  body("password")
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage("Password must contain 8 to 128 characters."),

  body("phone")
    .optional({ values: "null" })
    .isString()
    .isLength({ max: 20 })
    .withMessage("Phone number cannot exceed 20 characters."),
];

// Customer registration
router.post(
  "/register",
  [
    ...commonRegistrationValidation,
    body("address")
      .optional({ values: "null" })
      .isString()
      .isLength({ max: 300 })
      .withMessage("Address cannot exceed 300 characters."),
  ],
  validateRequest,
  register
);

// Technician self-registration
router.post(
  "/register-technician",
  [
    ...commonRegistrationValidation,
    body("skills")
      .isArray({ min: 1 })
      .withMessage("Select at least one service skill."),

    body("skills.*")
      .isIn([
        "plumbing",
        "electrical",
        "ac_repair",
        "appliance_repair",
      ])
      .withMessage("One or more service skills are invalid."),
  ],
  validateRequest,
  registerTechnician
);

// Login for customer, technician, and admin
router.post(
  "/login",
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("Enter a valid email address."),

    body("password")
      .isString()
      .notEmpty()
      .withMessage("Password is required."),
  ],
  validateRequest,
  login
);

// Google Sign-In & Sign-Up
router.post("/google", googleAuth);

// Password recovery
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Profile management routes (requires authentication)
router.get("/me", protect, getMe);
router.patch("/profile", protect, updateProfile);
router.patch("/change-password", protect, changePassword);

// Admin user management routes
router.get("/admin/users", protect, authorize("admin"), getAllUsersAdmin);
router.patch("/admin/users/:id", protect, authorize("admin"), updateUserAdmin);
router.delete("/admin/users/:id", protect, authorize("admin"), deleteUserAdmin);

export default router;
