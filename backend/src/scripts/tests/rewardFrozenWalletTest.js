
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";

import User from "../../models/User.js";
import Wallet from "../../models/Wallet.js";
import Transaction from "../../models/Transaction.js";

import { creditReward } from "../../services/rewardService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../../.env"),
});

async function runRewardFrozenWalletTest() {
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

    const admin = await User.findOne({
      email: "dhilip.test.admin@example.com",
    });

    if (!user || !admin) {
      throw new Error("Test user or admin not found");
    }

    const wallet = await Wallet.findOne({ user: user._id });

    if (!wallet) {
      throw new Error("Test wallet not found");
    }

    walletId = wallet._id;
    originalFrozenStatus = wallet.isFrozen;

    const balanceBefore = wallet.balances.get("VE") ?? 0;
    const testKey = `reward-frozen-${Date.now()}`;

    console.log("Balance before:", balanceBefore);
    console.log("Original frozen status:", originalFrozenStatus);

    await Wallet.updateOne(
      { _id: walletId },
      { $set: { isFrozen: true } }
    );

    console.log("Test wallet frozen");

    let rejected = false;

    try {
      await creditReward({
        userId: user._id,
        actorId: admin._id,
        currency: "VE",
        amount: 10,
        rewardReason: "Frozen wallet reward test",
        idempotencyKey: testKey,
      });

      console.log("Reward credit: UNEXPECTED SUCCESS");
    } catch (error) {
      rejected = true;
      console.log("Reward credit rejected:", error.message);
    }

    const walletAfter = await Wallet.findById(walletId);
    const balanceAfter = walletAfter.balances.get("VE") ?? 0;

    const transaction = await Transaction.findOne({
      user: user._id,
      idempotencyKey: testKey,
    });

    const rejectionPassed = rejected;
    const balancePassed = balanceAfter === balanceBefore;
    const transactionPassed = transaction === null;
    const frozenPassed = walletAfter.isFrozen === true;

    const passed =
      rejectionPassed &&
      balancePassed &&
      transactionPassed &&
      frozenPassed;

    console.log("\n====== REWARD FROZEN WALLET TEST ======");
    console.log("Reward rejected:", rejectionPassed ? "PASS" : "FAIL");
    console.log("Balance unchanged:", balancePassed ? "PASS" : "FAIL");
    console.log("No transaction:", transactionPassed ? "PASS" : "FAIL");
    console.log("Wallet frozen:", frozenPassed ? "PASS" : "FAIL");
    console.log("TEST RESULT:", passed ? "PASS" : "FAIL");

    if (!passed) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("Test error:", error.message);
    process.exitCode = 1;
  } finally {
    if (
      walletId &&
      originalFrozenStatus !== null &&
      mongoose.connection.readyState !== 0
    ) {
      await Wallet.updateOne(
        { _id: walletId },
        { $set: { isFrozen: originalFrozenStatus } }
      );

      console.log("Original wallet status restored");
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

runRewardFrozenWalletTest();
