import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Wallet from "../models/Wallet.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

async function checkWallet() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const wallet = await Wallet.findOne({
      user: "6b18f77abfd9ba83ae3b2eba",
    }).lean();

    console.log("Wallet from MongoDB:");
    console.log(JSON.stringify(wallet, null, 2));
  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkWallet();