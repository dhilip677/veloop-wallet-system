
import mongoose from "mongoose";

import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";

import { createAuditLog } from "./auditService.js";

import {
  WALLET_CURRENCIES,
  TRANSACTION_TYPES,
} from "../utils/constants.js";

// Credit reward to user's wallet safely
export const creditReward = async ({
  userId,
  actorId,
  currency,
  amount,
  rewardReason,
  reference,
  idempotencyKey,
}) => {
  if (!WALLET_CURRENCIES.includes(currency)) {
    const error = new Error("Invalid reward currency");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    const error = new Error("Invalid reward amount");
    error.statusCode = 400;
    throw error;
  }

  if (
    typeof rewardReason !== "string" ||
    !rewardReason.trim()
  ) {
    const error = new Error("Reward reason is required");
    error.statusCode = 400;
    throw error;
  }

  if (!actorId || !mongoose.isValidObjectId(actorId)) {
    const error = new Error("Valid admin ID is required");
    error.statusCode = 401;
    throw error;
  }

  const normalizedKey =
    typeof idempotencyKey === "string"
      ? idempotencyKey.trim()
      : null;

  if (idempotencyKey != null && !normalizedKey) {
    const error = new Error("Invalid idempotency key");
    error.statusCode = 400;
    throw error;
  }

  const reason = rewardReason.trim();

  // Find existing transaction for duplicate requests
  const findExistingTransaction = async (session = null) => {
    if (!normalizedKey) return null;

    let query = Transaction.findOne({
      user: userId,
      idempotencyKey: normalizedKey,
    });

    if (session) {
      query = query.session(session);
    }

    return query;
  };

  // Validate duplicate request details
  const validateExistingTransaction = (transaction) => {
    if (!transaction) return null;

    const isSameRequest =
      transaction.type === TRANSACTION_TYPES.CREDIT &&
      transaction.currency === currency &&
      transaction.amount === amount &&
      transaction.description === reason &&
      transaction.reference === (reference || null) &&
      transaction.metadata?.source === "REWARD";

    if (!isSameRequest) {
      const error = new Error(
        "Idempotency key already used with different reward details"
      );
      error.statusCode = 409;
      throw error;
    }

    return transaction;
  };

  const existingTransaction = await findExistingTransaction();

  if (existingTransaction) {
    return validateExistingTransaction(existingTransaction);
  }

  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      // Recheck duplicate request inside transaction
      const existing = await findExistingTransaction(session);

      if (existing) {
        result = validateExistingTransaction(existing);
        return;
      }

      const wallet = await Wallet.findOne({
        user: userId,
      }).session(session);

      if (!wallet) {
        const error = new Error("Wallet not found");
        error.statusCode = 404;
        throw error;
      }

      if (wallet.isFrozen) {
        const error = new Error("Wallet is frozen");
        error.statusCode = 403;
        throw error;
      }

      const balancePath = `balances.${currency}`;

      const balanceBefore =
        wallet.balances.get(currency) ?? 0;

      // Atomic wallet balance update
      const updatedWallet = await Wallet.findOneAndUpdate(
        {
          _id: wallet._id,
          user: userId,
          isFrozen: false,
        },
        {
          $inc: {
            [balancePath]: amount,
            version: 1,
          },
        },
        {
          new: true,
          session,
          runValidators: true,
        }
      );

      if (!updatedWallet) {
        const error = new Error("Reward credit failed");
        error.statusCode = 409;
        throw error;
      }

      const balanceAfter =
        updatedWallet.balances.get(currency) ?? 0;

      // Create transaction record
      const [transaction] = await Transaction.create(
        [
          {
            user: userId,
            wallet: wallet._id,
            type: TRANSACTION_TYPES.CREDIT,
            currency,
            amount,
            balanceBefore,
            balanceAfter,
            reference: reference || null,
            idempotencyKey: normalizedKey,
            description: reason,
            metadata: {
              source: "REWARD",
            },
          },
        ],
        { session }
      );

      // Create audit log with actual admin ID
      await createAuditLog({
        actor: actorId,
        action: "REWARD_CREDIT",
        entityType: "TRANSACTION",
        entityId: transaction._id,
        description: `Reward credited: ${reason}`,
        metadata: {
          currency,
          amount,
          reference: reference || null,
          userId,
        },
        session,
      });

      result = transaction;
    });

    return result;
  } catch (error) {
    // Handle concurrent duplicate requests
    if (error.code === 11000 && normalizedKey) {
      const existingTransaction = await findExistingTransaction();

      if (existingTransaction) {
        return validateExistingTransaction(existingTransaction);
      }
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

// Get reward history for a specific user
export const getUserRewardHistory = async (userId) => {
  const rewards = await Transaction.find({
    user: userId,
    "metadata.source": "REWARD",
  })
    .sort({ createdAt: -1 })
    .select(
      "currency amount type status description reference createdAt"
    )
    .lean();

  return rewards;
};
