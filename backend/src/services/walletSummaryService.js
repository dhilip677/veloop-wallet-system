
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";

import { WALLET_CURRENCIES } from "../utils/constants.js";

// Get complete wallet summary for a user
export const getWalletSummary = async (userId) => {
  const wallet = await Wallet.findOne({
    user: userId,
  }).lean();

  if (!wallet) {
    const error = new Error("Wallet not found");
    error.statusCode = 404;
    throw error;
  }

  const balances = {};

  for (const currency of WALLET_CURRENCIES) {
    balances[currency] =
      wallet.balances?.[currency] ?? 0;
  }

  const [
    totalTransactions,
    recentTransactions,
  ] = await Promise.all([
    Transaction.countDocuments({
      user: userId,
    }),

    Transaction.find({
      user: userId,
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .select(
        "type currency amount status description reference createdAt"
      )
      .lean(),
  ]);

  return {
    wallet: {
      id: wallet._id,
      balances,
      isFrozen: wallet.isFrozen,
      version: wallet.version,
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt,
    },

    summary: {
      totalTransactions,
    },

    recentTransactions,
  };
};
