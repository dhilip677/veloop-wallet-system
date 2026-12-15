import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Payout from "../models/Payout.js";
import Transaction from "../models/Transaction.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

async function checkTransactions() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const userId = "6b18f77abfd9ba83ae3b2eba";

    const payouts = await Payout.find({
  user: userId,
}).sort({ createdAt: -1 }).limit(10).lean();

console.log("DATABASE:", mongoose.connection.name);
console.log("PAYOUT COLLECTION:", Payout.collection.name);

    console.log("\nPAYOUT RECORDS:");
    console.log(JSON.stringify(payouts, null, 2));

    const payoutIds = payouts.map((p) => p._id);

    const transactions = await Transaction.find({
  user: userId,
}).sort({ createdAt: -1 }).limit(15).lean();

    console.log("\nDEBIT TRANSACTIONS:");
    console.log(JSON.stringify(transactions, null, 2));

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkTransactions();