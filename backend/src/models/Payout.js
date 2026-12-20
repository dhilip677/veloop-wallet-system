
import mongoose from "mongoose";

import {
  WALLET_CURRENCIES,
  PAYOUT_STATUS,
} from "../utils/constants.js";

const payoutSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },
    payoutOption: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "PayoutOption",
  required: true,
},

    currency: {
      type: String,
      enum: WALLET_CURRENCIES,
      required: true,
    },

    amount: {
  type: Number,
  required: true,
  min: [0.000001, "Payout amount must be greater than zero"],
  max: [1000000000, "Payout amount exceeds the allowed limit"],
},

payoutAmount: {
  type: Number,
  required: true,
  min: 0.01,
},
    status: {
      type: String,
      enum: Object.values(PAYOUT_STATUS),
      default: PAYOUT_STATUS.PENDING,
    },

    paymentMethod: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    paymentDetails: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      select: false,
    },

    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },

    reference: {
      type: String,
      unique: true,
      sparse: true,
    },

    failureReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },

    processedAt: {
      type: Date,
      default: null,
    },

    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate payout requests for the same user and key
payoutSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  }
);

// Payout history for a user
payoutSchema.index({ user: 1, createdAt: -1 });

// Admin payout processing
payoutSchema.index({ status: 1, createdAt: 1 });

const Payout = mongoose.model("Payout", payoutSchema);

export default Payout;
