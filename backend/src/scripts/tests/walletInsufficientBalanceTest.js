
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

async function runInsufficientBalanceTest() {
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
    const debitAmount = balanceBefore + 1000;
    const testId = `wallet-insufficient-${Date.now()}`;

    console.log("Balance before:", balanceBefore);
    console.log("Attempted debit:", debitAmount);

    let requestRejected = false;
    let errorMessage = "";

    try {
      await processWalletTransaction({
        userId: user._id,
        type: TRANSACTION_TYPES.DEBIT,
        currency: "VE",
        amount: debitAmount,
        description: "Insufficient balance test",
        idempotencyKey: testId,
        metadata: {
          source: "WALLET_INSUFFICIENT_BALANCE_TEST",
        },
      });
    } catch (error) {
      requestRejected = true;
      errorMessage = error.message;
      console.log("Debit request rejected:", errorMessage);
    }

    const walletAfter = await Wallet.findOne({
      user: user._id,
    });

    const balanceAfter = walletAfter.balances.get("VE") ?? 0;

    const transactions = await Transaction.find({
      user: user._id,
      idempotencyKey: testId,
    });

    const rejectionPassed = requestRejected;
    const balancePassed = balanceAfter === balanceBefore;
    const transactionPassed = transactions.length === 0;

    const passed =
      rejectionPassed && balancePassed && transactionPassed;

    console.log("\n========== INSUFFICIENT BALANCE TEST ==========");
    console.log("Balance before:", balanceBefore);
    console.log("Attempted debit:", debitAmount);
    console.log("Balance after:", balanceAfter);
    console.log("Transaction records:", transactions.length);

    console.log(
      "Rejection verification:",
      rejectionPassed ? "PASS" : "FAIL"
    );

    console.log(
      "Balance verification:",
      balancePassed ? "PASS" : "FAIL"
    );

    console.log(
      "Transaction verification:",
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

runInsufficientBalanceTest();
