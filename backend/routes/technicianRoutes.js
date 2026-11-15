import express from "express";
import {
  getMyTechnicianProfile,
  updateAvailability,
  updateLocation,
  getAllTechnicians,
  approveTechnician,
  createTechnician,
} from "../controllers/technicianController.js";
import {
  getMyAssignedJobs,
  acceptJob,
  startTripJob,
  startJob,
  completeJob,
} from "../controllers/technicianJobController.js";
import {
  protect,
  authorize,
  requireApprovedTechnician,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Technician profile: available after admin approval
router.get(
  "/me",
  authorize("technician"),
  requireApprovedTechnician,
  getMyTechnicianProfile
);

// Availability and GPS
router.patch(
  "/availability",
  authorize("technician"),
  requireApprovedTechnician,
  updateAvailability
);

router.patch(
  "/location",
  authorize("technician"),
  requireApprovedTechnician,
  updateLocation
);

// Technician job management
router.get(
  "/jobs",
  authorize("technician"),
  requireApprovedTechnician,
  getMyAssignedJobs
);

router.patch(
  "/jobs/:id/accept",
  authorize("technician"),
  requireApprovedTechnician,
  acceptJob
);

router.patch(
  "/jobs/:id/start-trip",
  authorize("technician"),
  requireApprovedTechnician,
  startTripJob
);

router.patch(
  "/jobs/:id/start",
  authorize("technician"),
  requireApprovedTechnician,
  startJob
);

router.patch(
  "/jobs/:id/complete",
  authorize("technician"),
  requireApprovedTechnician,
  completeJob
);

// Admin routes
router.post(
  "/",
  authorize("admin"),
  createTechnician
);

router.get(
  "/",
  authorize("admin"),
  getAllTechnicians
);

router.patch(
  "/:id/approve",
  authorize("admin"),
  approveTechnician
);

export default router;
