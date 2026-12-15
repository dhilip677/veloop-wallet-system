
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

async function runRollbackTest() {
  let originalCreate;
  let injectionEnabled = false;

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
    const idempotencyKey = `rollback-test-${Date.now()}`;

    console.log("Balance before:", initialBalance);

    // Inject a controlled failure during transaction creation.
    originalCreate = Transaction.create;

    Transaction.create = async function () {
      throw new Error("INTENTIONAL_TEST_FAILURE");
    };

    injectionEnabled = true;

    let expectedFailure = false;

    try {
      await processWalletTransaction({
        userId: user._id,
        type: TRANSACTION_TYPES.CREDIT,
        currency: "VE",
        amount: 7,
        description: "Wallet rollback failure test",
        idempotencyKey,
        metadata: {
          source: "WALLET_ROLLBACK_TEST",
        },
      });
    } catch (error) {
      expectedFailure =
        error.message === "INTENTIONAL_TEST_FAILURE";

      console.log("Injected failure:", error.message);
    } finally {
      Transaction.create = originalCreate;
      injectionEnabled = false;
    }

    const walletAfter = await Wallet.findOne({
      user: user._id,
    });

    const finalBalance = walletAfter.balances.get("VE") ?? 0;

    const transactionCount = await Transaction.countDocuments({
      user: user._id,
      idempotencyKey,
    });

    const failurePassed = expectedFailure;
    const balancePassed = finalBalance === initialBalance;
    const recordPassed = transactionCount === 0;

    const passed =
      failurePassed && balancePassed && recordPassed;

    console.log("\n========== WALLET ROLLBACK TEST ==========");
    console.log("Initial balance:", initialBalance);
    console.log("Final balance:", finalBalance);
    console.log("Transaction records:", transactionCount);

    console.log(
      "Failure injection verification:",
      failurePassed ? "PASS" : "FAIL"
    );

    console.log(
      "Balance rollback verification:",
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
    if (injectionEnabled && originalCreate) {
      Transaction.create = originalCreate;
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

runRollbackTest();
