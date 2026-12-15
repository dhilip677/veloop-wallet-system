
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";

import User from "../../models/User.js";
import Wallet from "../../models/Wallet.js";
import Transaction from "../../models/Transaction.js";

import { processWalletTransaction } from "../../services/walletService.js";
import { TRANSACTION_TYPES } from "../../utils/constants.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../../.env"),
});

async function runWalletIdempotencyConflictTest() {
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

    const walletBefore = await Wallet.findOne({
      user: user._id,
    });

    if (!walletBefore) {
      throw new Error("Test wallet not found");
    }

    const balanceBefore = walletBefore.balances.get("VE") ?? 0;
    const idempotencyKey = `wallet-conflict-${Date.now()}`;

    console.log("Balance before:", balanceBefore);

    // First request: 10 VE credit
    const firstTransaction = await processWalletTransaction({
      userId: user._id,
      type: TRANSACTION_TYPES.CREDIT,
      currency: "VE",
      amount: 10,
      description: "Wallet idempotency conflict test",
      idempotencyKey,
      metadata: {
        source: "WALLET_IDEMPOTENCY_CONFLICT_TEST",
      },
    });

    console.log("First request: SUCCESS");
    console.log("First transaction ID:", firstTransaction._id);

    // Second request: same key, different amount
    let secondRequestRejected = false;
    let conflictStatus = null;
    let conflictMessage = "";

    try {
      await processWalletTransaction({
        userId: user._id,
        type: TRANSACTION_TYPES.CREDIT,
        currency: "VE",
        amount: 20,
        description: "Wallet idempotency conflict test",
        idempotencyKey,
        metadata: {
          source: "WALLET_IDEMPOTENCY_CONFLICT_TEST",
        },
      });
    } catch (error) {
      secondRequestRejected = true;
      conflictStatus = error.statusCode ?? error.status ?? null;
      conflictMessage = error.message;
    }

    const walletAfter = await Wallet.findOne({
      user: user._id,
    });

    const balanceAfter = walletAfter.balances.get("VE") ?? 0;

    const transactions = await Transaction.find({
      user: user._id,
      idempotencyKey,
    });

    const balancePassed = balanceAfter === balanceBefore + 10;
    const transactionPassed = transactions.length === 1;
    const conflictPassed =
      secondRequestRejected && conflictStatus === 409;

    const passed =
      balancePassed && transactionPassed && conflictPassed;

    console.log("\n========== WALLET IDEMPOTENCY CONFLICT TEST ==========");
    console.log("First request amount: 10 VE");
    console.log("Second request amount: 20 VE");
    console.log("Second request rejected:", secondRequestRejected);
    console.log("Conflict status:", conflictStatus);
    console.log("Conflict message:", conflictMessage);
    console.log("Transaction records:", transactions.length);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);
    console.log("Expected balance:", balanceBefore + 10);

    console.log(
      "Conflict verification:",
      conflictPassed ? "PASS" : "FAIL"
    );

    console.log(
      "Balance verification:",
      balancePassed ? "PASS" : "FAIL"
    );

    console.log(
      "Single transaction verification:",
      transactionPassed ? "PASS" : "FAIL"
    );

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

runWalletIdempotencyConflictTest();
