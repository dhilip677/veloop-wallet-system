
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

async function runTransactionConsistencyTest() {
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

    const initialBalance = walletBefore.balances.get("VE") ?? 0;
    const testId = `wallet-consistency-${Date.now()}`;

    console.log("Initial balance:", initialBalance);

    // Credit 15 VE
    await processWalletTransaction({
      userId: user._id,
      type: TRANSACTION_TYPES.CREDIT,
      currency: "VE",
      amount: 15,
      description: "Transaction consistency credit test",
      idempotencyKey: `${testId}-credit`,
      metadata: {
        source: "WALLET_CONSISTENCY_TEST",
      },
    });

    console.log("Credit transaction completed: 15 VE");

    // Debit 5 VE
    await processWalletTransaction({
      userId: user._id,
      type: TRANSACTION_TYPES.DEBIT,
      currency: "VE",
      amount: 5,
      description: "Transaction consistency debit test",
      idempotencyKey: `${testId}-debit`,
      metadata: {
        source: "WALLET_CONSISTENCY_TEST",
      },
    });

    console.log("Debit transaction completed: 5 VE");

    const walletAfter = await Wallet.findOne({
      user: user._id,
    });

    const finalBalance = walletAfter.balances.get("VE") ?? 0;

    const transactions = await Transaction.find({
      user: user._id,
      idempotencyKey: {
        $in: [`${testId}-credit`, `${testId}-debit`],
      },
    });

    const creditTransaction = transactions.find(
      (transaction) => transaction.idempotencyKey === `${testId}-credit`
    );

    const debitTransaction = transactions.find(
      (transaction) => transaction.idempotencyKey === `${testId}-debit`
    );

    const creditPassed =
      creditTransaction &&
      creditTransaction.balanceBefore === initialBalance &&
      creditTransaction.balanceAfter === initialBalance + 15;

    const debitPassed =
      debitTransaction &&
      debitTransaction.balanceBefore === initialBalance + 15 &&
      debitTransaction.balanceAfter === initialBalance + 10;

    const balancePassed = finalBalance === initialBalance + 10;
    const recordPassed = transactions.length === 2;

    const passed =
      Boolean(creditPassed) &&
      Boolean(debitPassed) &&
      balancePassed &&
      recordPassed;

    console.log("\n========== TRANSACTION CONSISTENCY TEST ==========");
    console.log("Initial balance:", initialBalance);
    console.log("Credit amount: 15 VE");
    console.log("Debit amount: 5 VE");
    console.log("Credit balance before:", creditTransaction?.balanceBefore);
    console.log("Credit balance after:", creditTransaction?.balanceAfter);
    console.log("Debit balance before:", debitTransaction?.balanceBefore);
    console.log("Debit balance after:", debitTransaction?.balanceAfter);
    console.log("Final wallet balance:", finalBalance);
    console.log("Transaction records:", transactions.length);

    console.log(
      "Credit history verification:",
      creditPassed ? "PASS" : "FAIL"
    );

    console.log(
      "Debit history verification:",
      debitPassed ? "PASS" : "FAIL"
    );

    console.log(
      "Wallet balance verification:",
      balancePassed ? "PASS" : "FAIL"
    );

    console.log(
      "Transaction record verification:",
      recordPassed ? "PASS" : "FAIL"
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

runTransactionConsistencyTest();
