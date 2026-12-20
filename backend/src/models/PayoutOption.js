
import mongoose from "mongoose";

const payoutOptionSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: [
        "UPI",
        "PAYPAL",
        "AMAZON_GIFT_CARD",
        "GOOGLE_PLAY_GIFT_CARD",
      ],
      required: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    currency: {
      type: String,
      enum: ["VE"],
      default: "VE",
      required: true,
    },

    payoutAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    requiredAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    active: {
      type: Boolean,
      default: true,
    },

    eligibility: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Index for active payout options
payoutOptionSchema.index({
  method: 1,
  active: 1,
});

// Prevent duplicate payout amounts for the same method
payoutOptionSchema.index(
  { method: 1, payoutAmount: 1 },
  { unique: true }
);

const PayoutOption = mongoose.model(
  "PayoutOption",
  payoutOptionSchema
);

export default PayoutOption;
