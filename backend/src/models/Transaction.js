
import mongoose from "mongoose";
import {
  WALLET_CURRENCIES,
  TRANSACTION_TYPES,
  TRANSACTION_STATUS,
} from "../utils/constants.js";

const transactionSchema = new mongoose.Schema(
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

    type: {
      type: String,
      enum: Object.values(TRANSACTION_TYPES),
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
      min: [0.000001, "Amount must be greater than zero"],
    },

    balanceBefore: {
      type: Number,
      required: true,
      min: 0,
    },

    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: Object.values(TRANSACTION_STATUS),
      default: TRANSACTION_STATUS.COMPLETED,
    },

    reference: {
      type: String,
      trim: true,
      default: null,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
idempotencyKey: {
  type: String,
  trim: true,
  maxlength: [100, "Idempotency key cannot exceed 100 characters"],
  default: null,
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

// Efficient transaction history queries
transactionSchema.index({ user: 1, createdAt: -1 });

// Prevent duplicate requests when an idempotency key is supplied
transactionSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" },
    },
  }
);

const Transaction = mongoose.model(
  "Transaction",
  transactionSchema
);

export default Transaction;
