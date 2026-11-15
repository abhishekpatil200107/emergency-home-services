
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

dotenv.config();

const rl = readline.createInterface({ input, output });

const changeAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    if (!process.env.MONGODB_URI || !email) {
      throw new Error("Set MONGODB_URI and ADMIN_EMAIL in your .env file.");
    }

    const newPassword = await rl.question(
      "Enter your new admin password (minimum 12 characters): "
    );

    if (newPassword.length < 12) {
      throw new Error("Password must contain at least 12 characters.");
    }

    const confirmPassword = await rl.question(
      "Confirm your new admin password: "
    );

    if (newPassword !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const admin = await User.findOne({
      email,
      role: "admin",
    }).select("+password");

    if (!admin) {
      throw new Error("Admin account not found for ADMIN_EMAIL.");
    }

    // The User model hashes passwords in its pre-save hook.
    // Assign plaintext here so it is hashed exactly once.
    admin.password = newPassword;
    await admin.save();

    console.log("Admin password changed successfully.");
  } catch (error) {
    console.error("Password update failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
};

await changeAdminPassword();
