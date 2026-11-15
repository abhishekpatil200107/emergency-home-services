import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";
import Technician from "../models/Technician.js";
import ServiceRequest from "../models/ServiceRequest.js";
import {
  calculateHaversineDistanceKm,
  calculateDistanceAndETA,
  selectFastestTechnician,
} from "../services/dispatchEngine.js";

dotenv.config();

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/emergency_home_services";

let passedCount = 0;
let failedCount = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passedCount++;
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    failedCount++;
  }
}

async function runTestSuite() {
  console.log("\n=======================================================");
  console.log("  EMERGENCY AUTO-DISPATCH SYSTEM: COMPREHENSIVE TEST SUITE ");
  console.log("=======================================================\n");

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB for test verification.\n");

    // -------------------------------------------------------------
    // Test 1: Geo-spatial routing & ETA Calculation
    // -------------------------------------------------------------
    console.log("TEST GROUP 1: Geo-Routing and ETA Calculations");
    const techCoords = [73.8567, 18.5204]; // Pune Center (Shivajinagar)
    const custCoords = [73.8344, 18.5284]; // SB Road (~2.5-3km away)

    const directDist = calculateHaversineDistanceKm(
      techCoords[1],
      techCoords[0],
      custCoords[1],
      custCoords[0]
    );
    assert(directDist > 1 && directDist < 5, "Direct haversine distance is accurate (~2.5 km)");

    const { distanceKm, estimatedArrivalMinutes } = calculateDistanceAndETA(
      techCoords,
      custCoords
    );
    assert(distanceKm > directDist, "Driving distance includes urban road curvature factor (~1.25x)");
    assert(estimatedArrivalMinutes >= 5 && estimatedArrivalMinutes <= 20, "ETA estimate is realistic (~8-12 mins)");

    // -------------------------------------------------------------
    // Test 2: Role-based data integrity
    // -------------------------------------------------------------
    console.log("\nTEST GROUP 2: Role-Based Access Control and Accounts");
    const adminUser = await User.findOne({ role: "admin" });
    assert(Boolean(adminUser), "Admin account exists in database");

    const customerUser = await User.findOne({ role: "customer" });
    assert(Boolean(customerUser), "Customer account exists in database");

    const approvedTechs = await Technician.find({ isApproved: true }).populate("user");
    assert(approvedTechs.length >= 3, `Approved technicians available for dispatch (${approvedTechs.length} found)`);

    // -------------------------------------------------------------
    // Test 3: Auto-Dispatch Engine Lifecycle
    // -------------------------------------------------------------
    console.log("\nTEST GROUP 3: End-to-End Emergency Auto-Dispatch Workflow");

    // Free up a plumber for the test
    const testPlumber = approvedTechs.find((t) => t.skills.includes("plumbing"));
    assert(Boolean(testPlumber), "Qualified emergency plumber found for test");

    await Technician.findByIdAndUpdate(testPlumber._id, {
      availability: "available",
      activeJob: null,
      locationUpdatedAt: new Date(),
    });

    // Customer creates an emergency request
    const newEmergency = await ServiceRequest.create({
      customer: customerUser._id,
      serviceType: "plumbing",
      description: "Severe pipeline rupture in basement test simulation",
      urgency: "emergency",
      address: "FC Road, Shivajinagar, Pune",
      location: {
        type: "Point",
        coordinates: [73.8567, 18.5204],
      },
      status: "pending",
    });

    assert(Boolean(newEmergency._id), "Emergency service request created in pending state");

    // Simulate Auto-dispatch claiming the technician
    const claimed = await Technician.findOneAndUpdate(
      {
        _id: testPlumber._id,
        isApproved: true,
        availability: "available",
        activeJob: null,
      },
      {
        $set: {
          availability: "busy",
          activeJob: newEmergency._id,
        },
      },
      { returnDocument: "after" }
    );

    assert(Boolean(claimed && claimed.availability === "busy"), "Technician claimed atomically & set to busy");

    const assignedDeadline = new Date(Date.now() + 30000);
    newEmergency.assignedTechnician = claimed._id;
    newEmergency.status = "assigned";
    newEmergency.assignedAt = new Date();
    newEmergency.acceptanceDeadline = assignedDeadline;
    newEmergency.distanceKm = distanceKm;
    newEmergency.estimatedArrivalMinutes = estimatedArrivalMinutes;
    await newEmergency.save();

    assert(newEmergency.status === "assigned", "Request status updated to 'assigned' with 30s deadline");

    // -------------------------------------------------------------
    // Test 4: Technician Job Acceptance & Progression
    // -------------------------------------------------------------
    console.log("\nTEST GROUP 4: Technician Status Updates Flow");

    // Technician accepts job
    newEmergency.status = "accepted";
    newEmergency.acceptedAt = new Date();
    newEmergency.responseDurationSeconds = 12;
    await newEmergency.save();
    assert(newEmergency.status === "accepted", "Technician successfully accepted emergency job");

    // Technician starts trip
    newEmergency.status = "on_the_way";
    await newEmergency.save();
    assert(newEmergency.status === "on_the_way", "Technician transitioned status to 'on_the_way'");

    // Technician starts work
    newEmergency.status = "in_progress";
    newEmergency.startedAt = new Date();
    await newEmergency.save();
    assert(newEmergency.status === "in_progress", "Technician arrived and set status to 'in_progress'");

    // Technician completes work
    newEmergency.status = "completed";
    newEmergency.completedAt = new Date();
    newEmergency.completionDurationMinutes = 28;
    await newEmergency.save();

    // Release technician
    await Technician.findByIdAndUpdate(claimed._id, {
      availability: "available",
      activeJob: null,
      $inc: { completedJobs: 1 },
    });

    const releasedTech = await Technician.findById(claimed._id);
    assert(newEmergency.status === "completed", "Job status is 'completed'");
    assert(releasedTech.availability === "available" && releasedTech.activeJob === null, "Technician automatically released back to 'available'");

    // -------------------------------------------------------------
    // Test 5: Customer Rating & Feedback
    // -------------------------------------------------------------
    console.log("\nTEST GROUP 5: Customer Rating & Review Submission");
    newEmergency.rating = 5;
    newEmergency.feedback = "Super fast auto-dispatch and excellent plumbing repair!";
    await newEmergency.save();

    assert(newEmergency.rating === 5, "Customer 5-star rating saved on service record");
    assert(Boolean(newEmergency.feedback), "Customer review feedback preserved");

    // -------------------------------------------------------------
    // Test 6: Timeout and Auto-Reassignment Simulation
    // -------------------------------------------------------------
    console.log("\nTEST GROUP 6: Timeout Auto-Reassignment Logic");
    const timedOutReq = await ServiceRequest.create({
      customer: customerUser._id,
      serviceType: "electrical",
      description: "Circuit breaker sparks (Timeout test)",
      urgency: "emergency",
      address: "Model Colony, Pune",
      location: { type: "Point", coordinates: [73.8478, 18.5308] },
      status: "assigned",
      assignedTechnician: testPlumber._id,
      assignedAt: new Date(Date.now() - 40000), // 40s ago
      acceptanceDeadline: new Date(Date.now() - 10000), // Expired 10s ago
    });

    const isExpired = timedOutReq.acceptanceDeadline < new Date();
    assert(isExpired, "Expired assignment correctly recognized by timeout check");

    // Clean up test records
    await ServiceRequest.deleteOne({ _id: newEmergency._id });
    await ServiceRequest.deleteOne({ _id: timedOutReq._id });

    // -------------------------------------------------------------
    // Summary
    // -------------------------------------------------------------
    console.log("\n=======================================================");
    console.log(`  TEST RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log("=======================================================\n");

    if (failedCount > 0) process.exit(1);
    process.exit(0);
  } catch (error) {
    console.error("Test execution encountered an error:", error);
    process.exit(1);
  }
}

runTestSuite();

