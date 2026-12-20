import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

const promoteTestAdmin = async () => {
  try {
    if (process.env.NODE_ENV !== "test") {
      throw new Error("This script only runs in test mode");
    }

    if (!process.env.ADMIN_EMAIL) {
      throw new Error("ADMIN_EMAIL is missing");
    }

    await connectDB();

    if (mongoose.connection.name !== "veloop_wallet_test") {
      throw new Error("Safety check failed: unexpected database");
    }

    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();

    const admin = await User.findOneAndUpdate(
      { email },
      { $set: { role: "ADMIN" } },
      { new: true, runValidators: true }
    );

    if (!admin) {
      throw new Error("Admin account not found in test database");
    }

    console.log("Test admin role updated successfully");
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);

  } catch (error) {
    console.error("Admin update failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

promoteTestAdmin();