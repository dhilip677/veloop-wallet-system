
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

async function runFrozenWalletTest() {
  let walletId = null;
  let originalFrozenStatus = null;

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

    const wallet = await Wallet.findOne({
      user: user._id,
    });

    if (!wallet) {
      throw new Error("Test wallet not found");
    }

    walletId = wallet._id;
    originalFrozenStatus = wallet.isFrozen;

    const balanceBefore = wallet.balances.get("VE") ?? 0;
    const testId = `wallet-frozen-${Date.now()}`;

    console.log("Balance before:", balanceBefore);
    console.log("Original frozen status:", originalFrozenStatus);

    // Temporarily freeze the test wallet.
    await Wallet.updateOne(
      { _id: walletId },
      { $set: { isFrozen: true } }
    );

    console.log("Test wallet frozen");

    const operations = [
      {
        name: "CREDIT",
        type: TRANSACTION_TYPES.CREDIT,
        amount: 10,
        key: `${testId}-credit`,
      },
      {
        name: "DEBIT",
        type: TRANSACTION_TYPES.DEBIT,
        amount: 10,
        key: `${testId}-debit`,
      },
    ];

    let rejectedCount = 0;

    for (const operation of operations) {
      try {
        await processWalletTransaction({
          userId: user._id,
          type: operation.type,
          currency: "VE",
          amount: operation.amount,
          description: "Frozen wallet test",
          idempotencyKey: operation.key,
          metadata: {
            source: "WALLET_FROZEN_TEST",
          },
        });

        console.log(`${operation.name}: UNEXPECTED SUCCESS`);
      } catch (error) {
        rejectedCount++;
        console.log(`${operation.name}: REJECTED - ${error.message}`);
      }
    }

    const walletAfter = await Wallet.findById(walletId);
    const balanceAfter = walletAfter.balances.get("VE") ?? 0;

    const transactions = await Transaction.find({
      user: user._id,
      idempotencyKey: {
        $in: operations.map((operation) => operation.key),
      },
    });

    const rejectionPassed = rejectedCount === 2;
    const balancePassed = balanceAfter === balanceBefore;
    const transactionPassed = transactions.length === 0;
    const frozenPassed = walletAfter.isFrozen === true;

    const passed =
      rejectionPassed &&
      balancePassed &&
      transactionPassed &&
      frozenPassed;

    console.log("\n========== FROZEN WALLET TEST ==========");
    console.log("Total operations: 2");
    console.log("Rejected operations:", rejectedCount);
    console.log("Transaction records:", transactions.length);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);
    console.log("Wallet frozen:", walletAfter.isFrozen);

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

    console.log(
      "Frozen status verification:",
      frozenPassed ? "PASS" : "FAIL"
    );

    console.log("\nTEST RESULT:", passed ? "PASS" : "FAIL");

    if (!passed) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Test error:", error.message);
    process.exitCode = 1;
  } finally {
    // Always restore the wallet's original frozen status.
    if (
      walletId &&
      originalFrozenStatus !== null &&
      mongoose.connection.readyState !== 0
    ) {
      await Wallet.updateOne(
        { _id: walletId },
        { $set: { isFrozen: originalFrozenStatus } }
      );

      console.log("Original wallet frozen status restored");
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

runFrozenWalletTest();
