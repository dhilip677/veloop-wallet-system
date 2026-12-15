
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

const TEST_AMOUNT = 10;
const REQUEST_COUNT = 5;

async function runWalletDebitConcurrencyTest() {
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

    console.log("Balance before:", balanceBefore);

    const totalDebit = TEST_AMOUNT * REQUEST_COUNT;

    if (balanceBefore < totalDebit) {
      throw new Error("Insufficient test wallet balance");
    }

    const testId = `wallet-debit-concurrency-${Date.now()}`;

    console.log("Starting concurrent debit requests...");

    const results = await Promise.allSettled(
      Array.from({ length: REQUEST_COUNT }, (_, index) =>
        processWalletTransaction({
          userId: user._id,
          type: TRANSACTION_TYPES.DEBIT,
          currency: "VE",
          amount: TEST_AMOUNT,
          description: "Wallet debit concurrency test",
          idempotencyKey: `${testId}-${index + 1}`,
          metadata: {
            source: "WALLET_DEBIT_CONCURRENCY_TEST",
          },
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

    const balanceAfter = walletAfter.balances.get("VE") ?? 0;

    const transactions = await Transaction.find({
      user: user._id,
      idempotencyKey: {
        $regex: `^${testId}-`,
      },
    });

    const expectedBalance =
      balanceBefore - successful.length * TEST_AMOUNT;

    const balancePassed = balanceAfter === expectedBalance;
    const transactionPassed =
      transactions.length === successful.length;

    const passed =
      successful.length === REQUEST_COUNT &&
      balancePassed &&
      transactionPassed;

    console.log("\n========== WALLET DEBIT CONCURRENCY TEST ==========");
    console.log("Total requests:", REQUEST_COUNT);
    console.log("Successful requests:", successful.length);
    console.log("Failed requests:", failed.length);
    console.log("Transaction records:", transactions.length);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);
    console.log("Expected balance:", expectedBalance);

    console.log(
      "Balance verification:",
      balancePassed ? "PASS" : "FAIL"
    );

    console.log(
      "Transaction verification:",
      transactionPassed ? "PASS" : "FAIL"
    );

    if (failed.length > 0) {
      failed.forEach((result, index) => {
        console.log(
          `Failed request ${index + 1}:`,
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

runWalletDebitConcurrencyTest();
