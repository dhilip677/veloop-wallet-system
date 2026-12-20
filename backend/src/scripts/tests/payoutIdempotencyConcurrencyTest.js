
import dotenv from "dotenv";
import mongoose from "mongoose";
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

const TEST_EMAIL = "dhilip.test@example.com";
const TEST_AMOUNT = 5;
const REQUEST_COUNT = 5;

const idempotencyKey = `same-key-test-${Date.now()}`;

const paymentMethod = "UPI";

const paymentDetails = {
  upiId: "dhilip.test@upi",
};

const runTest = async () => {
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
      email: TEST_EMAIL,
    });

    if (!user) {
      throw new Error("Test user not found");
    }

    const wallet = await Wallet.findOne({
      user: user._id,
    });

    const payoutOption = await PayoutOption.findOne({
  method: "UPI",
  active: true,
}).sort({ requiredAmount: 1 });

if (!payoutOption) {
  throw new Error("Active UPI payout option not found in test database");
}

    if (!wallet) {
      throw new Error("Wallet not found");
    }

    const balanceBefore = wallet.balances.get("VE") ?? 0;

    console.log("BALANCE BEFORE:", balanceBefore);
    console.log("IDEMPOTENCY KEY:", idempotencyKey);

   if (balanceBefore < payoutOption.requiredAmount) {
  throw new Error(
    `Insufficient VE balance. Required: ${payoutOption.requiredAmount}, Found: ${balanceBefore}`
  );
}

    console.log("Starting 5 simultaneous payout requests...");

    const requests = Array.from(
      { length: REQUEST_COUNT },
      () =>
        createPayout({
  userId: user._id,
  payoutOptionId: payoutOption._id,
  paymentMethod: payoutOption.method,
  paymentDetails,
  idempotencyKey,
})
    );

    const results = await Promise.allSettled(requests);

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    );

    const failed = results.filter(
      (result) => result.status === "rejected"
    );

    const payoutIds = [
      ...new Set(
        successful.map((result) =>
          result.value._id.toString()
        )
      ),
    ];

    const payouts = await Payout.find({
      user: user._id,
      idempotencyKey,
    });

    const payoutRecords = payouts.length;

    const debitTransactions = await Transaction.countDocuments({
      user: user._id,
      type: "DEBIT",
      reference: {
        $in: payouts.map((payout) => payout._id.toString()),
      },
    });

    const updatedWallet = await Wallet.findOne({
      user: user._id,
    });

    const balanceAfter =
      updatedWallet.balances.get("VE") ?? 0;

   const expectedBalance =
  balanceBefore - payoutOption.requiredAmount;

    console.log("\n========== IDEMPOTENCY TEST ==========");
    console.log("Total requests:", REQUEST_COUNT);
    console.log("Successful requests:", successful.length);
    console.log("Failed requests:", failed.length);
    console.log("Unique payout IDs:", payoutIds.length);
    console.log("Payout records:", payoutRecords);
    console.log("Debit transactions:", debitTransactions);
    console.log("Balance before:", balanceBefore);
    console.log("Balance after:", balanceAfter);
    console.log("Expected balance:", expectedBalance);

    if (failed.length > 0) {
      failed.forEach((result, index) => {
        console.log(
          `Failed request ${index + 1}:`,
          result.reason?.message
        );
      });
    }

    const passed =
      successful.length === REQUEST_COUNT &&
      failed.length === 0 &&
      payoutIds.length === 1 &&
      payoutRecords === 1 &&
      debitTransactions === 1 &&
      balanceAfter === expectedBalance;

    console.log("\nTEST RESULT:", passed ? "PASS" : "FAIL");

    if (!passed) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("TEST ERROR:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

runTest();
