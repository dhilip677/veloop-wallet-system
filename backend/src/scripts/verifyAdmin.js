
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import connectDB from "../config/db.js";

const verifyAdmin = async () => {
  try {
    await connectDB();

    const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("Admin environment variables are missing");
    }

    const admin = await User.findOne({ email }).select("+password");

    if (!admin) {
      throw new Error("Admin account not found");
    }

    const passwordMatches = await admin.comparePassword(password);

    console.log("Admin email:", admin.email);
    console.log("Admin role:", admin.role);
    console.log(
      "Environment password verification:",
      passwordMatches ? "PASS" : "FAIL"
    );

  } catch (error) {
    console.error("Verification failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

verifyAdmin();
