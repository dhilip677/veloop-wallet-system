
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";

const createAdmin = async () => {
  try {
    const {
      ADMIN_NAME,
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
    } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("Admin environment variables are missing");
    }

    // Connect to MongoDB first
    await connectDB();

    // Check whether the email already exists
    const normalizedEmail = ADMIN_EMAIL.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      throw new Error(
        "An account with this email already exists"
      );
    }

    // Create Admin account
    const admin = await User.create({
      name: ADMIN_NAME,
      email: normalizedEmail,
      password: ADMIN_PASSWORD,
      role: "ADMIN",
    });

    // Create Admin wallet
    try {
      await Wallet.create({
        user: admin._id,
      });
    } catch (error) {
      await User.deleteOne({
        _id: admin._id,
      });

      throw error;
    }

    console.log("----------------------------------");
    console.log("Admin account created successfully");
    console.log(`Admin Email: ${admin.email}`);
    console.log("----------------------------------");

  } catch (error) {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
