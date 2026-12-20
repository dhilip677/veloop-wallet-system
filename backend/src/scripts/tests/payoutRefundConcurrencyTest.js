
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import User from "../../models/User.js";
import Wallet from "../../models/Wallet.js";
import Payout from "../../models/Payout.js";
import PayoutOption from "../../models/PayoutOption.js";
import Transaction from "../../models/Transaction.js";

import {
  createPayout,
  updatePayoutStatus,
} from "../../services/payoutService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../../.env"),
});

const TEST_AMOUNT = 5;

async function runPayoutRefundConcurrencyTest() {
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

    const admin = await User.findOne({
      email: "dhilip.test.admin@example.com",
      role: "ADMIN",
    });

    if (!user || !admin) {
      throw new Error("Test user or test admin not found");
    }

    const walletBefore = await Wallet.findOne({
      user: user._id,
    });

    if (!walletBefore) {
      throw new Error("Test wallet not found");
    }

    const balanceBefore =
      walletBefore.balances.get("VE") ?? 0;

    console.log("BALANCE BEFORE:", balanceBefore);
if (balanceBefore < payoutOption.requiredAmount) {
  throw new Error(
    `Insufficient VE balance. Required: ${payoutOption.requiredAmount}, Available: ${balanceBefore}`
  );
}
    const testId = `refund-concurrency-${Date.now()}`;

    // Create one payout using the test user
    const payout = await createPayout({
  userId: user._id,
  payoutOptionId: payoutOption._id,
  paymentMethod: payoutOption.method,
  paymentDetails: {
    upiId: "refund-test@okaxis",
  },
  idempotencyKey: testId,
});

    console.log("PAYOUT ID:", payout._id.toString());
    console.log("Starting two simultaneous rejection requests...");

    // Two admins' requests attempt to reject the same payout
    const results = await Promise.allSettled([
      updatePayoutStatus({
        payoutId: payout._id,
        status: "REJECTED",
        adminId: admin._id,
        failureReason: "Refund concurrency test",
      }),
      updatePayoutStatus({
        payoutId: payout._id,
        status: "REJECTED",
        adminId: admin._id,
        failureReason: "Refund concurrency test",
      }),
    ]);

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

    const finalPayout = await Payout.findById(payout._id);

    const refundCount = await Transaction.countDocuments({
      user: user._id,
      reference: payout._id.toString(),
      type: "CREDIT",
      "metadata.source": "PAYOUT_REFUND",
    });

    const debitCount = await Transaction.countDocuments({
      user: user._id,
      reference: payout._id.toString(),
      type: "DEBIT",
    });

    // Payout debit must be refunded exactly once
    const balancePassed = balanceAfter === balanceBefore;
    const payoutStatusPassed = finalPayout?.status === "REJECTED";
    const refundPassed = refundCount === 1;
    const debitPassed = debitCount === 1;
    const requestPassed =
      successful.length === 1 && failed.length === 1;

    const passed =
      requestPassed &&
      balancePassed &&
      payoutStatusPassed &&
      refundPassed &&
      debitPassed;

    console.log("\n========== PAYOUT REFUND CONCURRENCY TEST ==========");
    console.log("Total requests: 2");
    console.log("Successful requests:", successful.length);
    console.log("Failed requests:", failed.length);
    console.log("Final payout status:", finalPayout?.status);
    console.log("Debit transactions:", debitCount);
    console.log("Refund transactions:", refundCount);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);
    console.log(
      "Balance verification:",
      balancePassed ? "PASS" : "FAIL"
    );
    console.log(
      "Payout status verification:",
      payoutStatusPassed ? "PASS" : "FAIL"
    );
    console.log(
      "Single refund verification:",
      refundPassed ? "PASS" : "FAIL"
    );

    if (failed.length > 0) {
      console.log("\nExpected rejected request details:");

      failed.forEach((result, index) => {
        console.log(
          `Rejected request ${index + 1}:`,
          result.reason?.message || result.reason
        );
      });
    }

    console.log("\nTEST RESULT:", passed ? "PASS" : "FAIL");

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

runPayoutRefundConcurrencyTest();
