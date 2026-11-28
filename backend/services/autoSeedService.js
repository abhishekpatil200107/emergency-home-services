import User from "../models/User.js";
import Technician from "../models/Technician.js";

/**
 * Ensures that the system always has an Admin user and initial demo accounts
 * upon connecting to MongoDB (especially critical for fresh cloud deployments like MongoDB Atlas on Render).
 */
export async function ensureAdminAndInitialData() {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || "adminhome@gmail.com").trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || "adminhome@123";

    // 1. Ensure Admin exists and password is fresh
    let admin = await User.findOne({ email: adminEmail }).select("+password");
    if (!admin) {
      admin = await User.create({
        name: process.env.ADMIN_NAME || "Operations Administrator",
        email: adminEmail,
        password: adminPassword,
        role: "admin",
        phone: "+91 9876543210",
        address: "Emergency Dispatch Operations HQ",
        isActive: true,
      });
      console.log(`[Auto-Seed] Created default Admin account: ${adminEmail}`);
    } else {
      admin.role = "admin";
      admin.isActive = true;
      admin.password = adminPassword;
      await admin.save();
      console.log(`[Auto-Seed] Synced & verified Admin account: ${adminEmail}`);
    }

    // 2. Ensure Demo Customer exists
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
      console.log("[Auto-Seed] Created Demo Customer: customer@example.com");
    }

    // 3. Ensure baseline demo technicians exist if none found
    const techCount = await Technician.countDocuments();
    if (techCount === 0) {
      const demoTechs = [
        {
          name: "Suresh Patil (Plumbing Specialist)",
          email: "plumber.suresh@example.com",
          phone: "+91 9822112233",
          skills: ["plumbing"],
          coordinates: [74.2465, 17.0442],
        },
        {
          name: "Amit Sharma (Electrical Hazard Specialist)",
          email: "electrician.amit@example.com",
          phone: "+91 9822223344",
          skills: ["electrical"],
          coordinates: [74.2448, 17.043],
        },
        {
          name: "Pravin Desai (AC & HVAC Specialist)",
          email: "ac.pravin@example.com",
          phone: "+91 9822334455",
          skills: ["ac_repair"],
          coordinates: [74.2458, 17.0438],
        },
        {
          name: "Santosh Mane (Appliance Master)",
          email: "appliance.santosh@example.com",
          phone: "+91 9822445566",
          skills: ["appliance_repair"],
          coordinates: [74.2439, 17.0422],
        },
      ];

      for (const t of demoTechs) {
        let u = await User.findOne({ email: t.email });
        if (!u) {
          u = await User.create({
            name: t.name,
            email: t.email,
            password: "technician@123",
            role: "technician",
            phone: t.phone,
            isActive: true,
          });
        }
        await Technician.create({
          user: u._id,
          skills: t.skills,
          location: {
            type: "Point",
            coordinates: t.coordinates,
          },
          availability: "available",
          isApproved: true,
          averageRating: 4.9,
          ratingCount: 15,
          completedJobs: 20,
        });
      }
      console.log("[Auto-Seed] Seeded baseline demo technicians for emergency dispatch.");
    }
  } catch (err) {
    console.warn("[Auto-Seed] Notice during auto-seed:", err.message);
  }
}
