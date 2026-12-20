
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import User from "../../models/User.js";
import Wallet from "../../models/Wallet.js";
import Payout from "../../models/Payout.js";
import PayoutOption from "../../models/PayoutOption.js";
import Transaction from "../../models/Transaction.js";
import { createPayout } from "../../services/payoutService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../../.env"),
});

const TEST_AMOUNT = 5;
const REQUEST_COUNT = 5;

async function runPayoutConcurrencyTest() {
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
    const payoutOption = await PayoutOption.findOne({
  method: "UPI",
  active: true,
}).sort({ requiredAmount: 1 });

if (!payoutOption) {
  throw new Error("Active UPI payout option not found in test database");
}

    if (!user) {
      throw new Error("Test user not found");
    }

    const walletBefore = await Wallet.findOne({
      user: user._id,
    });

    if (!walletBefore) {
      throw new Error("Wallet not found");
    }

    const balanceBefore =
      walletBefore.balances.get("VE") ?? 0;

    console.log("BALANCE BEFORE:", balanceBefore);

    const requiredBalance = TEST_AMOUNT * REQUEST_COUNT;

    if (balanceBefore < requiredBalance) {
      throw new Error(
        `Insufficient VE balance. Required: ${requiredBalance}, Available: ${balanceBefore}`
      );
    }

    const testId = `payout-concurrency-${Date.now()}`;

    console.log("TEST ID:", testId);
    console.log("Starting concurrent payout requests...");

    const results = await Promise.allSettled(
      Array.from({ length: REQUEST_COUNT }, (_, index) =>
       createPayout({
  userId: user._id,
  payoutOptionId: payoutOption._id,
  paymentMethod: payoutOption.method,
  paymentDetails: {
    upiId: "concurrency-test@okaxis",
  },
  idempotencyKey: `${testId}-${index + 1}`,
})
      )
    );

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    );

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    const walletAfter = await Wallet.findOne({
      user: user._id,
    });

    if (!walletAfter) {
      throw new Error("Wallet not found after test");
    }

    const balanceAfter =
      walletAfter.balances.get("VE") ?? 0;

    const expectedBalance =
      balanceBefore - successful.length * TEST_AMOUNT;

    const balancePassed =
      balanceAfter === expectedBalance;

    const testPayouts = await Payout.find({
      user: user._id,
      idempotencyKey: {
        $regex: `^${testId}-`,
      },
    });

    const payoutIds = testPayouts.map((payout) =>
      payout._id.toString()
    );

    const transactionCount =
      await Transaction.countDocuments({
        user: user._id,
        reference: { $in: payoutIds },
        type: "DEBIT",
      });

    const payoutCount = testPayouts.length;

    const passed =
      successful.length === REQUEST_COUNT &&
      payoutCount === REQUEST_COUNT &&
      transactionCount === REQUEST_COUNT &&
      balancePassed;

    console.log("\n========== PAYOUT CONCURRENCY TEST ==========");
    console.log("Total requests:", REQUEST_COUNT);
    console.log("Successful requests:", successful.length);
    console.log("Failed requests:", failed.length);
    console.log("Payout records:", payoutCount);
    console.log("Debit transactions:", transactionCount);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);
    console.log("Expected balance:", expectedBalance);
    console.log(
      "Balance verification:",
      balancePassed ? "PASS" : "FAIL"
    );

    console.log("\nTEST RESULT:", passed ? "PASS" : "FAIL");

    if (failed.length > 0) {
      console.log("\nFailed request details:");

      failed.forEach((result, index) => {
        console.log(
          `Failed request ${index + 1}:`,
          result.reason?.message || result.reason
        );
      });
    }

    if (!passed) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Test error:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

runPayoutConcurrencyTest();
