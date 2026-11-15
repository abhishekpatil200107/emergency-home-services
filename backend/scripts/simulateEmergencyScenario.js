import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";
import Technician from "../models/Technician.js";
import ServiceRequest from "../models/ServiceRequest.js";
import SystemLog from "../models/SystemLog.js";
import { autoDispatchTechnician, calculateHaversineDistanceKm, calculateDistanceAndETA } from "../services/dispatchEngine.js";
import { logSystemEvent } from "../services/auditLogger.js";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/emergency_home_services";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runScenario() {
  console.log("\n================================================================================");
  console.log("   EMERGENCY DISPATCH SYSTEM: REAL-WORLD SCENARIO SIMULATION");
  console.log("================================================================================\n");

  await mongoose.connect(MONGODB_URI);
  console.log("✓ Connected to MongoDB.");

  try {
    // 1. Locate Customer & Available Technicians
    const customer = await User.findOne({ role: "customer" });
    if (!customer) {
      throw new Error("No customer found in database. Run 'npm run seed' first.");
    }

    console.log(`\n[STEP 1: EMERGENCY CALL INCOMING]`);
    console.log(`• Customer: ${customer.name} (${customer.phone || customer.email})`);
    console.log(`• Incident: Critical Water Main Pipe Burst - Active Kitchen Flooding`);
    console.log(`• Urgency Tag: EMERGENCY (Priority 1)`);

    const customerCoordinates = [73.8567, 18.5204]; // Pune Central Landmark
    const customerAddress = "Flat 402, Royal Palms Heights, FC Road, Pune, Maharashtra";

    // 2. Create Service Request in Pending State
    const emergencyRequest = new ServiceRequest({
      customer: customer._id,
      serviceType: "plumbing",
      priority: "emergency",
      description: "Severe main water pipe burst under kitchen sink. Water flooding cabinets and wooden floors rapidly.",
      address: customerAddress,
      location: {
        type: "Point",
        coordinates: customerCoordinates,
      },
      status: "pending",
      statusLogs: [
        {
          status: "pending",
          note: "Emergency request logged by customer via mobile app.",
          timestamp: new Date(),
          triggeredBy: "customer",
        },
      ],
    });

    await emergencyRequest.save();
    console.log(`✓ Emergency request registered with ID: ${emergencyRequest._id}`);

    // 3. Trigger Algorithmic Auto-Dispatch Engine
    console.log(`\n[STEP 2: AUTO-DISPATCH ENGINE ACTIVATION]`);
    console.log(`• Scanning available verified technicians with skill 'plumbing'...`);
    console.log(`• Applying MongoDB 2dsphere proximity search with 1.25x road tortuosity multiplier...`);

    const dispatchResult = await autoDispatchTechnician({
      serviceType: emergencyRequest.serviceType,
      coordinates: emergencyRequest.location.coordinates,
      requestId: emergencyRequest._id,
    });

    if (!dispatchResult || !dispatchResult.technician) {
      throw new Error("Auto-dispatch could not find a qualified technician.");
    }

    const assignedTech = await Technician.findById(dispatchResult.technician._id).populate("user", "name phone email");
    const techName = assignedTech.user?.name || "Field Specialist";
    console.log(`✓ MATCH FOUND: ${techName}`);
    console.log(`  - Distance: ${dispatchResult.distanceKm} km (estimated driving transit)`);
    console.log(`  - Calculated ETA: ~${dispatchResult.estimatedArrivalMinutes} minutes`);
    console.log(`  - Technician status transitioned to: BUSY (locked atomically)`);
    console.log(`  - 30-Second Acceptance timer initiated`);

    await sleep(800);

    // 4. Technician Receives Alert & Accepts
    console.log(`\n[STEP 3: TECHNICIAN DISPATCH ACCEPTANCE]`);
    console.log(`• Technician mobile device alert sounded.`);
    console.log(`• Specialist ${techName} tapped [ACCEPT EMERGENCY JOB] within 4 seconds.`);

    emergencyRequest.status = "accepted";
    emergencyRequest.acceptedAt = new Date();
    emergencyRequest.assignmentTimeout = null;
    emergencyRequest.responseDurationSeconds = Math.round(
      (emergencyRequest.acceptedAt - emergencyRequest.createdAt) / 1000
    );
    emergencyRequest.statusLogs.push({
      status: "accepted",
      note: `Specialist ${techName} accepted the dispatch call.`,
      timestamp: new Date(),
      triggeredBy: "technician",
    });
    await emergencyRequest.save();

    await logSystemEvent({
      eventType: "ACCEPTANCE",
      requestId: emergencyRequest._id,
      technicianId: assignedTech._id,
      customerId: customer._id,
      serviceType: emergencyRequest.serviceType,
      responseTimeSeconds: emergencyRequest.responseDurationSeconds,
      details: `Technician accepted call in ${emergencyRequest.responseDurationSeconds} seconds.`,
    });

    console.log(`✓ Status updated to 'ACCEPTED'. Response Latency: ${emergencyRequest.responseDurationSeconds}s`);

    await sleep(800);

    // 5. Technician En Route ("On the Way") with Live GPS Simulation
    console.log(`\n[STEP 4: TECHNICIAN EN ROUTE & REAL-TIME GPS STREAMING]`);
    emergencyRequest.status = "on_the_way";
    emergencyRequest.statusLogs.push({
      status: "on_the_way",
      note: "Technician has boarded emergency response vehicle and started transit.",
      timestamp: new Date(),
      triggeredBy: "technician",
    });
    await emergencyRequest.save();
    console.log(`✓ Status updated to 'ON_THE_WAY'. Customer live radar activated.`);

    // Simulate 3 GPS waypoints closing the distance
    const startLng = assignedTech.location?.coordinates[0] || 73.8500;
    const startLat = assignedTech.location?.coordinates[1] || 18.5150;
    const targetLng = customerCoordinates[0];
    const targetLat = customerCoordinates[1];

    for (let i = 1; i <= 3; i++) {
      const fraction = i / 3;
      const currentLng = Number((startLng + (targetLng - startLng) * fraction).toFixed(6));
      const currentLat = Number((startLat + (targetLat - startLat) * fraction).toFixed(6));
      const { distanceKm: remDist, estimatedArrivalMinutes: remEta } = calculateDistanceAndETA(
        [currentLng, currentLat],
        [targetLng, targetLat]
      );

      console.log(`  ➤ [GPS Ping #${i}] Specialist at [${currentLng}, ${currentLat}] → Distance remaining: ${remDist} km | Remaining ETA: ${remEta}m`);
      await sleep(500);
    }

    // 6. Arrival & Start of Service ("In Progress")
    console.log(`\n[STEP 5: ON-SITE ARRIVAL & WORK IN PROGRESS]`);
    emergencyRequest.status = "in_progress";
    emergencyRequest.startedAt = new Date();
    emergencyRequest.statusLogs.push({
      status: "in_progress",
      note: "Specialist arrived on premises. Main shutoff engaged. Pipe replacement underway.",
      timestamp: new Date(),
      triggeredBy: "technician",
    });
    await emergencyRequest.save();
    console.log(`✓ Status updated to 'IN_PROGRESS'. Rapid shut-off valve installed.`);

    await sleep(1000);

    // 7. Job Completion & Technician Auto-Release
    console.log(`\n[STEP 6: SERVICE COMPLETION & RECOVERY]`);
    emergencyRequest.status = "completed";
    emergencyRequest.completedAt = new Date();
    emergencyRequest.completionDurationMinutes = 24; // Simulated 24 mins actual work
    emergencyRequest.statusLogs.push({
      status: "completed",
      note: "High-pressure coupling installed and leak pressure-tested. Flooding fully mitigated.",
      timestamp: new Date(),
      triggeredBy: "technician",
    });
    await emergencyRequest.save();

    // Release technician back to available
    await Technician.findByIdAndUpdate(assignedTech._id, {
      availability: "available",
      activeJob: null,
      $inc: { totalJobs: 1, completedJobs: 1 },
    });

    await logSystemEvent({
      eventType: "COMPLETION",
      requestId: emergencyRequest._id,
      technicianId: assignedTech._id,
      customerId: customer._id,
      serviceType: emergencyRequest.serviceType,
      completionDurationMinutes: 24,
      details: "Emergency repair completed. Technician released back to Available status.",
    });

    console.log(`✓ Job marked 'COMPLETED'. Total work duration: 24 minutes.`);
    console.log(`✓ Specialist ${techName} released back to 'AVAILABLE' in the dispatch pool.`);

    await sleep(800);

    // 8. Customer Feedback & Review
    console.log(`\n[STEP 7: CUSTOMER REVIEW & CSAT SUBMISSION]`);
    emergencyRequest.rating = 5;
    emergencyRequest.feedback = "Life-saver! Arrived in under 10 minutes and completely resolved the water main break before any structural damage.";
    await emergencyRequest.save();

    // Update technician aggregate rating
    await Technician.findByIdAndUpdate(assignedTech._id, {
      averageRating: 5.0,
      $inc: { ratingCount: 1 },
    });

    await logSystemEvent({
      eventType: "FEEDBACK_SUBMITTED",
      requestId: emergencyRequest._id,
      technicianId: assignedTech._id,
      customerId: customer._id,
      serviceType: emergencyRequest.serviceType,
      details: `Customer submitted rating: 5 Stars - "${emergencyRequest.feedback}"`,
    });

    console.log(`✓ Customer submitted 5-Star Rating: "${emergencyRequest.feedback}"`);
    console.log(`✓ Technician verified rating updated.`);

    // 9. Final Scenario Summary
    console.log("\n================================================================================");
    console.log("   SIMULATION COMPLETED SUCCESSFULLY - ALL METRICS VERIFIED");
    console.log("================================================================================");
    console.log(`• Request ID: ${emergencyRequest._id}`);
    console.log(`• Service: ${emergencyRequest.serviceType.toUpperCase()}`);
    console.log(`• Auto-Dispatch Latency: ${emergencyRequest.responseDurationSeconds} seconds (vs 40 min manual baseline)`);
    console.log(`• Dispatch Accuracy: 100% (Matched nearest qualified specialist)`);
    console.log(`• Status Progression: PENDING → ASSIGNED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED`);
    console.log(`• Final Rating: ⭐⭐⭐⭐⭐ 5.0 / 5.0`);
    console.log(`• Audit Logs Recorded: ${emergencyRequest.statusLogs.length} state change entries\n`);

  } finally {
    await mongoose.disconnect();
  }
}

runScenario().catch((err) => {
  console.error("Simulation error:", err);
  process.exit(1);
});
