
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import Payout from "../models/Payout.js";

import { WALLET_CURRENCIES } from "../utils/constants.js";

// Get admin dashboard statistics
export const getAdminDashboardStats = async () => {
  const [
    totalUsers,
    activeUsers,
    totalWallets,
    frozenWallets,
    totalTransactions,
    totalPayouts,
    pendingPayouts,
    completedPayouts,
    rejectedPayouts,
    currencyBalances,
  ] = await Promise.all([
    User.countDocuments(),

    User.countDocuments({
      isActive: true,
    }),

    Wallet.countDocuments(),

    Wallet.countDocuments({
      isFrozen: true,
    }),

    Transaction.countDocuments(),

    Payout.countDocuments(),

    Payout.countDocuments({
      status: "PENDING",
    }),

    Payout.countDocuments({
      status: "COMPLETED",
    }),

    Payout.countDocuments({
      status: "REJECTED",
    }),

    Wallet.aggregate([
      {
        $project: {
          balances: {
            $objectToArray: {
              $ifNull: ["$balances", {}],
            },
          },
        },
      },
      {
        $unwind: "$balances",
      },
      {
        $group: {
          _id: "$balances.k",
          totalBalance: {
            $sum: "$balances.v",
          },
        },
      },
    ]),
  ]);

  // Prepare balances for all supported currencies
  const walletBalances = {};

  for (const currency of WALLET_CURRENCIES) {
    walletBalances[currency] = 0;
  }

  for (const balance of currencyBalances) {
    if (WALLET_CURRENCIES.includes(balance._id)) {
      walletBalances[balance._id] = balance.totalBalance;
    }
  }

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: totalUsers - activeUsers,
    },

    wallets: {
      total: totalWallets,
      frozen: frozenWallets,
      active: totalWallets - frozenWallets,
      balances: walletBalances,
    },

    transactions: {
      total: totalTransactions,
    },

    payouts: {
      total: totalPayouts,
      pending: pendingPayouts,
      completed: completedPayouts,
      rejected: rejectedPayouts,
    },
  };
};
