
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";

import User from "../../models/User.js";
import Wallet from "../../models/Wallet.js";

import { creditReward } from "../../services/rewardService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../../.env"),
});

const runConcurrencyTest = async () => {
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

    console.log("Test database connected");

    const user = await User.findOne({
      email: "dhilip.test@example.com",
    });

    if (!user) {
      throw new Error("Test user not found");
    }

    const admin = await User.findOne({
      email: "dhilip.test.admin@example.com",
      role: "ADMIN",
    });

    if (!admin) {
      throw new Error("Test admin not found");
    }

    const walletBefore = await Wallet.findOne({
      user: user._id,
    });

    if (!walletBefore) {
      throw new Error("Test wallet not found");
    }

    const initialBalance =
      walletBefore.balances.get("VE") ?? 0;

    console.log("Initial VE Balance:", initialBalance);

    const testId = `concurrency-${Date.now()}`;

    const requests = Array.from(
      { length: 5 },
      (_, index) =>
        creditReward({
          userId: user._id,
          actorId: admin._id,
          currency: "VE",
          amount: 10,
          rewardReason: "Concurrency testing",
          reference: `${testId}-${index + 1}`,
          idempotencyKey: `${testId}-${index + 1}`,
        })
    );

    const results = await Promise.allSettled(requests);

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    );

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    const walletAfter = await Wallet.findOne({
      user: user._id,
    });

    const finalBalance =
      walletAfter.balances.get("VE") ?? 0;

    console.log("Successful Requests:", successful.length);
    console.log("Failed Requests:", failed.length);
    console.log("Final VE Balance:", finalBalance);
    console.log("Expected VE Balance:", initialBalance + 50);

    for (const failure of failed) {
      console.error("Request failed:", failure.reason.message);
    }

    if (
      successful.length === 5 &&
      finalBalance === initialBalance + 50
    ) {
      console.log("PASS: Concurrent reward test successful");
    } else {
      console.log("FAIL: Please investigate the results");
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Test Error:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

runConcurrencyTest();
