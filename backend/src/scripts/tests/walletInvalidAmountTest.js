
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

async function runWalletInvalidAmountTest() {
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
    const testId = `wallet-invalid-amount-${Date.now()}`;

    const invalidAmounts = [0, -10, NaN];
    let rejectedCount = 0;

    console.log("Balance before:", balanceBefore);
    console.log("Testing invalid amounts...");

    for (let index = 0; index < invalidAmounts.length; index++) {
      try {
        await processWalletTransaction({
          userId: user._id,
          type: TRANSACTION_TYPES.CREDIT,
          currency: "VE",
          amount: invalidAmounts[index],
          description: "Invalid amount test",
          idempotencyKey: `${testId}-${index + 1}`,
        });

        console.log(`Amount ${invalidAmounts[index]}: UNEXPECTED SUCCESS`);
      } catch (error) {
        rejectedCount++;
        console.log(
          `Amount ${invalidAmounts[index]}: REJECTED - ${error.message}`
        );
      }
    }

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

    const balancePassed = balanceAfter === balanceBefore;
    const transactionPassed = transactions.length === 0;
    const rejectionPassed = rejectedCount === invalidAmounts.length;

    const passed =
      rejectionPassed && balancePassed && transactionPassed;

    console.log("\n========== WALLET INVALID AMOUNT TEST ==========");
    console.log("Invalid amount cases:", invalidAmounts.length);
    console.log("Rejected requests:", rejectedCount);
    console.log("Unexpected successful requests:",
      invalidAmounts.length - rejectedCount
    );
    console.log("Transaction records:", transactions.length);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);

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

runWalletInvalidAmountTest();
