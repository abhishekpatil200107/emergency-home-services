import express from "express";
import {
  createServiceRequest,
  getMyServiceRequests,
  getServiceRequestById,
  cancelServiceRequest,
  submitFeedback,
  getAllAdminServiceRequests,
  getAdminAnalytics,
  adminManualAssign,
  getAdminSystemLogs,
} from "../controllers/serviceRequestController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// All service request routes require authentication
router.use(protect);

// Admin endpoints (must be defined before /:id)
router.get("/admin/all", authorize("admin"), getAllAdminServiceRequests);
router.get("/admin/analytics", authorize("admin"), getAdminAnalytics);
router.get("/admin/system-logs", authorize("admin"), getAdminSystemLogs);
router.post("/admin/manual-assign", authorize("admin"), adminManualAssign);

// Customer endpoints
router.post("/", authorize("customer"), createServiceRequest);
router.get("/my", authorize("customer"), getMyServiceRequests);
router.patch("/:id/cancel", authorize("customer"), cancelServiceRequest);
router.post("/:id/feedback", authorize("customer"), submitFeedback);

// View one service request (Customer or Admin)
router.get("/:id", authorize("customer", "admin"), getServiceRequestById);

export default router;
