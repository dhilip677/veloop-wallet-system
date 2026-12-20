import mongoose from "mongoose";
import dotenv from "dotenv";
import PayoutOption from "../models/PayoutOption.js";

dotenv.config();

const payoutOptions = [
  { method: "UPI", name: "₹10 UPI", payoutAmount: 10, requiredAmount: 2400 },
  { method: "UPI", name: "₹25 UPI", payoutAmount: 25, requiredAmount: 5800 },
  { method: "UPI", name: "₹50 UPI", payoutAmount: 50, requiredAmount: 10000 },
  { method: "UPI", name: "₹100 UPI", payoutAmount: 100, requiredAmount: 19500 },
  { method: "UPI", name: "₹150 UPI", payoutAmount: 150, requiredAmount: 28500 },
  { method: "UPI", name: "₹300 UPI", payoutAmount: 300, requiredAmount: 52500 },
  { method: "UPI", name: "₹500 UPI", payoutAmount: 500, requiredAmount: 80500 },
  { method: "UPI", name: "₹1000 UPI", payoutAmount: 1000, requiredAmount: 150000 },
  {
  method: "UPI",
  name: "UPI Test Option",
  payoutAmount: 0.01,
  requiredAmount: 5,
},
];

const seedTestPayoutOptions = async () => {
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

    for (const option of payoutOptions) {
      await PayoutOption.updateOne(
        {
          method: option.method,
          payoutAmount: option.payoutAmount,
        },
        {
          $set: {
            ...option,
            currency: "VE",
            active: true,
          },
        },
        { upsert: true }
      );
    }

    console.log("Test database payout options seeded successfully.");
  } catch (error) {
    console.error("Test seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

seedTestPayoutOptions();