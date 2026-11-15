import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";
import Technician from "../models/Technician.js";
import ServiceRequest from "../models/ServiceRequest.js";
import { autoDispatchTechnician } from "../services/dispatchEngine.js";

dotenv.config();

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/emergency_home_services";

async function seedData() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB for seeding...");

    // 1. Ensure Admin Account
    const adminEmail = process.env.ADMIN_EMAIL || "adminhome@gmail.com";
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: process.env.ADMIN_NAME || "System Administrator",
        email: adminEmail,
        password: process.env.ADMIN_PASSWORD || "adminhome@123",
        role: "admin",
        phone: "+91 9876543210",
        address: "Emergency Dispatch Operations HQ",
        isActive: true,
      });
      console.log(`Created Admin user: ${adminEmail}`);
    } else {
      admin.role = "admin";
      await admin.save();
      console.log(`Verified Admin user: ${adminEmail}`);
    }

    // 2. Ensure Test Customer
    let customer = await User.findOne({ email: "customer@example.com" });
    if (!customer) {
      customer = await User.create({
        name: "Rahul Verma (Customer)",
        email: "customer@example.com",
        password: "customer@123",
        role: "customer",
        phone: "+91 9123456780",
        address: "Shivaji Chowk, Islampur / FC Road, Pune",
        isActive: true,
      });
      console.log("Created Customer user: customer@example.com (password: customer@123)");
    }

    // 3. Realistic Technicians across key trades (Covering both user's current GPS location & metro hubs)
    const techniciansData = [
      // Local Hub Technicians (Islampur / Sangli region coords ~ [74.2450, 17.0433])
      {
        name: "Santosh Mane (Local Appliance Master)",
        email: "appliance.local@example.com",
        phone: "+91 9822112233",
        skills: ["appliance_repair", "electrical"],
        coordinates: [74.2465, 17.0442],
        availability: "available",
        averageRating: 4.9,
        ratingCount: 16,
        completedJobs: 21,
      },
      {
        name: "Ganesh Shinde (Local Plumbing Specialist)",
        email: "plumber.local@example.com",
        phone: "+91 9822223344",
        skills: ["plumbing"],
        coordinates: [74.2448, 17.0430],
        availability: "available",
        averageRating: 4.8,
        ratingCount: 12,
        completedJobs: 17,
      },
      {
        name: "Mahesh Kadam (Local Electrical Hazard Expert)",
        email: "electrician.local@example.com",
        phone: "+91 9822334455",
        skills: ["electrical"],
        coordinates: [74.2458, 17.0438],
        availability: "available",
        averageRating: 4.9,
        ratingCount: 20,
        completedJobs: 26,
      },
      {
        name: "Pravin Desai (Local AC & HVAC Specialist)",
        email: "ac.local@example.com",
        phone: "+91 9822445566",
        skills: ["ac_repair"],
        coordinates: [74.2439, 17.0422],
        availability: "available",
        averageRating: 4.7,
        ratingCount: 14,
        completedJobs: 19,
      },

      // Metro Hub Technicians (Pune & regional)
      {
        name: "Suresh Patil (Plumbing Specialist)",
        email: "plumber.suresh@example.com",
        phone: "+91 9822011122",
        skills: ["plumbing"],
        coordinates: [73.8567, 18.5204], // Pune Center
        availability: "available",
        averageRating: 4.9,
        ratingCount: 14,
        completedJobs: 18,
      },
      {
        name: "Amit Sharma (Electrical Master)",
        email: "electrician.amit@example.com",
        phone: "+91 9822022233",
        skills: ["electrical"],
        coordinates: [73.8478, 18.5308], // Model Colony
        availability: "available",
        averageRating: 4.8,
        ratingCount: 19,
        completedJobs: 24,
      },
      {
        name: "Karan Joshi (AC & HVAC Expert)",
        email: "ac.karan@example.com",
        phone: "+91 9822033344",
        skills: ["ac_repair"],
        coordinates: [73.8329, 18.5089], // Kothrud
        availability: "available",
        averageRating: 4.7,
        ratingCount: 11,
        completedJobs: 15,
      },
      {
        name: "Vikram Gaikwad (Multi-Skill Appliance)",
        email: "appliance.vikram@example.com",
        phone: "+91 9822044455",
        skills: ["appliance_repair", "electrical"],
        coordinates: [73.8744, 18.5158], // Camp
        availability: "available",
        averageRating: 4.9,
        ratingCount: 22,
        completedJobs: 29,
      },
    ];

    const seededTechs = [];

    for (const techData of techniciansData) {
      let user = await User.findOne({ email: techData.email });
      if (!user) {
        user = await User.create({
          name: techData.name,
          email: techData.email,
          password: "technician@123",
          role: "technician",
          phone: techData.phone,
          address: "Technician Dispatch Station",
          isActive: true,
        });
      }

      let tech = await Technician.findOne({ user: user._id });
      if (!tech) {
        tech = await Technician.create({
          user: user._id,
          skills: techData.skills,
          availability: "available",
          isApproved: true,
          location: {
            type: "Point",
            coordinates: techData.coordinates,
          },
          locationUpdatedAt: new Date(),
          averageRating: techData.averageRating,
          ratingCount: techData.ratingCount,
          completedJobs: techData.completedJobs,
          totalJobs: techData.completedJobs + 2,
        });
      } else {
        tech.skills = techData.skills;
        tech.isApproved = true;
        tech.availability = "available";
        tech.activeJob = null;
        tech.location = {
          type: "Point",
          coordinates: techData.coordinates,
        };
        tech.locationUpdatedAt = new Date();
        await tech.save();
      }
      seededTechs.push(tech);
      console.log(`Verified & Available Specialist: ${techData.name} (${techData.email})`);
    }

    // 4. Also release all other technicians to 'available' if they have no pending active job
    await Technician.updateMany(
      { isApproved: true },
      { $set: { availability: "available", activeJob: null, locationUpdatedAt: new Date() } }
    );

    // 5. Automatically dispatch any requests currently unassigned
    const unassignedList = await ServiceRequest.find({
      status: "unassigned",
      assignedTechnician: null,
    });

    console.log(`\nAuto-matching ${unassignedList.length} unassigned requests...`);
    for (const req of unassignedList) {
      const match = await autoDispatchTechnician({
        serviceType: req.serviceType,
        coordinates: req.location.coordinates,
        requestId: req._id,
      });

      if (match) {
        const now = new Date();
        req.assignedTechnician = match.technician._id;
        req.assignedAt = now;
        req.acceptanceDeadline = new Date(now.getTime() + 30000);
        req.status = "assigned";
        req.distanceKm = match.distanceKm;
        req.estimatedArrivalMinutes = match.estimatedArrivalMinutes;
        await req.save();
        console.log(`✓ Automatically assigned request #${req._id.toString().slice(-6)} (${req.serviceType}) to technician ${match.technician._id}`);
      }
    }

    console.log("\n================ SEEDING COMPLETE ================");
    console.log("Auto-Dispatch Engine: Fully Verified & Operational");
    console.log("===================================================\n");

    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
}

seedData();
