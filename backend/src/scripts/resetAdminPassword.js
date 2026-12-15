
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import connectDB from "../config/db.js";

const resetAdminPassword = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const newPassword = process.env.ADMIN_PASSWORD;

    if (!email || !newPassword) {
      throw new Error("Admin environment variables are missing");
    }

    if (newPassword.length < 8) {
      throw new Error("Admin password must be at least 8 characters");
    }

    await connectDB();

    const admin = await User.findOne({ email });

    if (!admin) {
      throw new Error("Admin account not found");
    }

    if (admin.role !== "ADMIN") {
      throw new Error("Account does not have ADMIN privileges");
    }

    admin.password = newPassword;
    await admin.save();

    console.log("Admin password reset successfully");
    console.log("Admin email:", admin.email);
    console.log("Admin role:", admin.role);

  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

resetAdminPassword();
