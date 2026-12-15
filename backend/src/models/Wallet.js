
import mongoose from "mongoose";
import { WALLET_CURRENCIES } from "../utils/constants.js";

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    balances: {
      type: Map,
      of: {
        type: Number,
        min: 0,
        default: 0,
      },
      default: () =>
        new Map(
          WALLET_CURRENCIES.map((currency) => [currency, 0])
        ),
    },

    isFrozen: {
      type: Boolean,
      default: false,
    },

    version: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure all supported currencies have a balance
walletSchema.pre("validate", function () {
  for (const currency of WALLET_CURRENCIES) {
    if (!this.balances.has(currency)) {
      this.balances.set(currency, 0);
    }
  }
});

const Wallet = mongoose.model("Wallet", walletSchema);

export default Wallet;
