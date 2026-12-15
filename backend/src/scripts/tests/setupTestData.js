
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import User from "../../models/User.js";
import Wallet from "../../models/Wallet.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../../.env"),
});

const setupTestData = async () => {
  try {
    const testUri = process.env.TEST_MONGO_URI;

    if (!testUri) {
      throw new Error("TEST_MONGO_URI is missing");
    }

    const databaseName = new URL(testUri).pathname.replace("/", "");

    if (databaseName !== "veloop_wallet_test") {
      throw new Error("Safety check failed: incorrect test database");
    }

    await mongoose.connect(testUri);

    if (mongoose.connection.name !== "veloop_wallet_test") {
      throw new Error("Connected to an unexpected database");
    }

    console.log("Connected to test database");

    // Create test user
    const userEmail = "dhilip.test@example.com";

    let testUser = await User.findOne({ email: userEmail });

    if (!testUser) {
      testUser = await User.create({
        name: "VELoop Test User",
        email: userEmail,
        password: "TestUser@12345",
        role: "USER",
      });

      console.log("Test user created");
    } else {
      console.log("Test user already exists");
    }
    // Create or verify test admin
    const adminEmail = "dhilip.test.admin@example.com";

    let testAdmin = await User.findOne({ email: adminEmail });

    if (!testAdmin) {
      testAdmin = await User.create({
        name: "VELoop Test Admin",
        email: adminEmail,
        password: "TestAdmin@12345",
        role: "ADMIN",
      });

      console.log("Test admin created with ADMIN role");
    } else {
      console.log("Existing test admin role:", testAdmin.role);

      if (testAdmin.role !== "ADMIN") {
        testAdmin.role = "ADMIN";
        await testAdmin.save();

        console.log("Test admin role corrected to ADMIN");
      } else {
        console.log("Test admin role already correct");
      }
    }


    // Create test user's wallet if missing
    let wallet = await Wallet.findOne({
      user: testUser._id,
    });

    if (!wallet) {
      wallet = new Wallet({
        user: testUser._id,
      });

      wallet.balances.set("VE", 1000);
      await wallet.save();

      console.log("Test wallet created with 1000 VE");
    } else {
      console.log("Test wallet already exists");
    }

    console.log("Test setup completed");
    console.log("Test user:", userEmail);
    console.log("Test admin:", adminEmail);
    console.log("Current VE balance:", wallet.balances.get("VE") ?? 0);
  } catch (error) {
    console.error("Test setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

setupTestData();
