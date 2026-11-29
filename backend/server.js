import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/authRoutes.js";
import technicianRoutes from "./routes/technicianRoutes.js";
import serviceRequestRoutes from "./routes/serviceRequestRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

import User from "./models/User.js";
import Technician from "./models/Technician.js";
import ServiceRequest from "./models/ServiceRequest.js";
import { startAssignmentTimeoutWorker } from "./services/assignmentTimeoutWorker.js";
import { ensureAdminAndInitialData } from "./services/autoSeedService.js";
import { upload } from "./middleware/uploadMiddleware.js";
import { protect } from "./middleware/authMiddleware.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

const PORT = process.env.PORT || 5000;
const clientUrlEnv = process.env.CLIENT_URL || "http://localhost:5173";
const allowedOrigins = clientUrlEnv
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  if (clientUrlEnv === "*" || allowedOrigins.includes("*")) return true;
  if (allowedOrigins.includes(origin)) return true;
  if (
    origin.endsWith(".onrender.com") ||
    origin.endsWith(".vercel.app") ||
    origin.includes("localhost") ||
    origin.includes("127.0.0.1")
  ) {
    return true;
  }
  return false;
};

let stopAssignmentTimeoutWorker = null;
let isShuttingDown = false;

// =====================================================
// SOCKET.IO CONFIGURATION
// =====================================================

const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      callback(null, isOriginAllowed(origin));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  },
});

// Make Socket.IO available to API controllers
app.set("io", io);

// =====================================================
// SECURITY AND MIDDLEWARE
// =====================================================

app.use(helmet({ crossOriginResourcePolicy: false }));

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, isOriginAllowed(origin));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Static file hosting for image uploads
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Apply rate limiting before API routes
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  })
);

// =====================================================
// API ROUTES (Supports both /api/* and root /* fallbacks)
// =====================================================

app.use(["/api/auth", "/auth"], authRoutes);
app.use(["/api/technicians", "/technicians"], technicianRoutes);
app.use(["/api/service-requests", "/service-requests"], serviceRequestRoutes);
app.use(["/api/notifications", "/notifications"], notificationRoutes);

// Image upload endpoint
app.post(["/api/upload", "/upload"], protect, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No image file provided.",
    });
  }

  const imageUrl = `/uploads/${req.file.filename}`;
  return res.status(200).json({
    success: true,
    message: "Image uploaded successfully.",
    imageUrl,
  });
});

// =====================================================
// HEALTH & AUTO-SEED ENDPOINTS
// =====================================================

app.get(["/", "/api"], (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Emergency Home Services Auto-Dispatch API is running.",
    environment: process.env.NODE_ENV || "development",
  });
});

app.get(["/api/health", "/health"], async (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  let adminExists = false;
  if (connected) {
    try {
      adminExists = (await User.exists({ role: "admin" })) !== null;
    } catch {}
  }

  return res.status(connected ? 200 : 503).json({
    success: connected,
    server: "running",
    database: connected ? "connected" : "disconnected",
    adminConfigured: adminExists,
    timestamp: new Date().toISOString(),
  });
});

// Direct endpoint to trigger or verify database seeding on deployed cloud
app.get(["/api/seed", "/seed"], async (req, res) => {
  try {
    await ensureAdminAndInitialData();
    return res.status(200).json({
      success: true,
      message: "Database seeded successfully. Admin account: adminhome@gmail.com / adminhome@123",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// =====================================================
// SOCKET.IO AUTHENTICATION
// =====================================================

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (typeof token !== "string" || !token.trim()) {
      return next(new Error("Authentication token required."));
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured.");
      return next(new Error("Authentication is not configured."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded.userId !== "string" ||
      !mongoose.isValidObjectId(decoded.userId)
    ) {
      return next(new Error("Invalid authentication token."));
    }

    const user = await User.findById(decoded.userId).select("-password");

    if (!user || !user.isActive) {
      return next(new Error("Invalid or inactive account."));
    }

    socket.user = user;
    return next();
  } catch {
    return next(new Error("Invalid or expired authentication token."));
  }
});

// =====================================================
// AUTHENTICATED SOCKET CONNECTIONS & ROOMS
// =====================================================

io.on("connection", async (socket) => {
  const userId = socket.user._id.toString();
  console.log(`[Socket] Connected: ${socket.id} (${socket.user.name} - ${socket.user.role})`);

  // Join personal user room
  socket.join(`user:${userId}`);

  // If technician, join technician room and trade role rooms
  if (socket.user.role === "technician") {
    try {
      const technician = await Technician.findOne({ user: socket.user._id });
      if (technician) {
        socket.join(`technician:${technician._id.toString()}`);
        socket.join("technicians_room");
        if (Array.isArray(technician.skills)) {
          technician.skills.forEach((skill) => {
            socket.join(`role:${skill}`);
          });
        }
        console.log(`[Socket] Technician joined rooms: technician:${technician._id}, role:[${(technician.skills || []).join(", ")}]`);
      }
    } catch (err) {
      console.error("[Socket] Error finding technician:", err.message);
    }
  }

  // If admin, join admin monitoring room
  if (socket.user.role === "admin") {
    socket.join("admin_room");
    console.log(`[Socket] Admin joined admin_room`);
  }

  // Real-time tracking subscription
  socket.on("request:subscribe", async (requestId, callback) => {
    const respond = typeof callback === "function" ? callback : () => {};

    try {
      if (
        typeof requestId !== "string" ||
        !mongoose.isValidObjectId(requestId)
      ) {
        return respond({
          success: false,
          message: "Invalid service request ID.",
        });
      }

      const query = { _id: requestId };
      if (socket.user.role === "customer") {
        query.customer = socket.user._id;
      }

      const serviceRequest = await ServiceRequest.findOne(query);

      if (!serviceRequest) {
        return respond({
          success: false,
          message: "Service request not found or access denied.",
        });
      }

      await socket.join(`request:${serviceRequest._id.toString()}`);

      return respond({
        success: true,
        message: "Live tracking connected.",
      });
    } catch (error) {
      console.error("Tracking subscription error:", error.message);
      return respond({
        success: false,
        message: "Could not connect to live tracking.",
      });
    }
  });

  socket.on("disconnect", () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
  });
});

// =====================================================
// JSON ERROR HANDLER
// =====================================================

app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  return res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "An unexpected server error occurred."
        : err.message,
  });
});

// =====================================================
// START SERVER
// =====================================================

const startServer = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from backend/.env");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing from backend/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully.");

    // Ensure Admin and baseline demo accounts exist on MongoDB Atlas
    await ensureAdminAndInitialData();

    // Start the timeout worker
    stopAssignmentTimeoutWorker = startAssignmentTimeoutWorker(io);

    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running at http://0.0.0.0:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
      console.log(
        `Assignment timeout: ${
          Number(process.env.ASSIGNMENT_TIMEOUT_SECONDS) || 30
        } seconds`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

// =====================================================
// GRACEFUL SHUTDOWN
// =====================================================

const shutdown = async () => {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log("Shutting down server...");

  if (typeof stopAssignmentTimeoutWorker === "function") {
    stopAssignmentTimeoutWorker();
    stopAssignmentTimeoutWorker = null;
  }

  httpServer.close();
  io.close();

  try {
    await mongoose.disconnect();
    console.log("MongoDB disconnected.");
    process.exit(0);
  } catch (error) {
    console.error("Shutdown error:", error.message);
    process.exit(1);
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
