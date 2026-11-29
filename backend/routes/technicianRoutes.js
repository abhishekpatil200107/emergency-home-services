import express from "express";
import {
  getMyTechnicianProfile,
  updateAvailability,
  updateLocation,
  getAllTechnicians,
  approveTechnician,
  createTechnician,
  updateTechnicianAdmin,
  deleteTechnicianAdmin,
  inviteTechnician,
  getInviteDetails,
  acceptTechnicianInvite,
  resendTechnicianInvite,
} from "../controllers/technicianController.js";
import {
  getMyAssignedJobs,
  getPendingRequests,
  claimPendingJob,
  dismissPendingJob,
  restoreDismissedJobs,
  acceptJob,
  declineJob,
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

// Public invitation routes (no authentication required)
router.get("/invite-details", getInviteDetails);
router.post("/accept-invite", acceptTechnicianInvite);

// All routes below require authentication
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

router.get(
  "/pending-requests",
  authorize("technician"),
  requireApprovedTechnician,
  getPendingRequests
);

router.patch(
  "/jobs/:id/claim",
  authorize("technician"),
  requireApprovedTechnician,
  claimPendingJob
);

router.patch(
  "/jobs/:id/ignore",
  authorize("technician"),
  requireApprovedTechnician,
  dismissPendingJob
);

router.delete(
  "/jobs/:id/dismiss",
  authorize("technician"),
  requireApprovedTechnician,
  dismissPendingJob
);

router.post(
  "/jobs/restore-dismissed",
  authorize("technician"),
  requireApprovedTechnician,
  restoreDismissedJobs
);

router.patch(
  "/jobs/:id/accept",
  authorize("technician"),
  requireApprovedTechnician,
  acceptJob
);

router.patch(
  "/jobs/:id/decline",
  authorize("technician"),
  requireApprovedTechnician,
  declineJob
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
  "/invite",
  authorize("admin"),
  inviteTechnician
);

router.post(
  "/:id/resend-invite",
  authorize("admin"),
  resendTechnicianInvite
);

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

router.patch(
  "/:id",
  authorize("admin"),
  updateTechnicianAdmin
);

router.delete(
  "/:id",
  authorize("admin"),
  deleteTechnicianAdmin
);

export default router;
