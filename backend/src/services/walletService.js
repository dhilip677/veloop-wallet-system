
import mongoose from "mongoose";

import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";

import {
  WALLET_CURRENCIES,
  TRANSACTION_TYPES,
} from "../utils/constants.js";

// Get user's wallet
export const getWallet = async (userId) => {
  const wallet = await Wallet.findOne({
    user: userId,
  });

  if (!wallet) {
    const error = new Error("Wallet not found");
    error.statusCode = 404;
    throw error;
  }

  return wallet;
};

// Process wallet credit or debit transaction
export const processWalletTransaction = async ({
  userId,
  type,
  currency,
  amount,
  description = "",
  idempotencyKey = null,
  metadata = {},
}) => {
  if (!WALLET_CURRENCIES.includes(currency)) {
    const error = new Error("Invalid wallet currency");
    error.statusCode = 400;
    throw error;
  }

  if (!Object.values(TRANSACTION_TYPES).includes(type)) {
    const error = new Error("Invalid transaction type");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    const error = new Error("Amount must be greater than zero");
    error.statusCode = 400;
    throw error;
  }

  if (typeof description !== "string") {
    const error = new Error("Invalid transaction description");
    error.statusCode = 400;
    throw error;
  }

  const normalizedDescription = description.trim();

  const normalizedKey =
    typeof idempotencyKey === "string"
      ? idempotencyKey.trim()
      : null;

  if (idempotencyKey != null && !normalizedKey) {
    const error = new Error("Invalid idempotency key");
    error.statusCode = 400;
    throw error;
  }

  // Find existing transaction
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

  // Check whether duplicate request has identical details
  const validateExistingTransaction = (transaction) => {
    if (!transaction) return null;

    const isSameRequest =
      transaction.type === type &&
      transaction.currency === currency &&
      transaction.amount === amount &&
      transaction.description === normalizedDescription &&
      transaction.metadata?.source !== "REWARD";

    if (!isSameRequest) {
      const error = new Error(
        "Idempotency key already used with different transaction details"
      );
      error.statusCode = 409;
      throw error;
    }

    return transaction;
  };

  // Check duplicate before starting transaction
  const existingTransaction = await findExistingTransaction();

  if (existingTransaction) {
    return validateExistingTransaction(existingTransaction);
  }

  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      // Recheck duplicate inside transaction
      const existing = await findExistingTransaction(session);

      if (existing) {
        result = validateExistingTransaction(existing);
        return;
      }

      // Find user's wallet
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

      // Check sufficient balance for debit
      if (
        type === TRANSACTION_TYPES.DEBIT &&
        balanceBefore < amount
      ) {
        const error = new Error("Insufficient wallet balance");
        error.statusCode = 400;
        throw error;
      }

      const balanceChange =
        type === TRANSACTION_TYPES.CREDIT
          ? amount
          : -amount;

      // Atomic wallet balance update
      const filter = {
        _id: wallet._id,
        user: userId,
        isFrozen: false,
      };

      if (type === TRANSACTION_TYPES.DEBIT) {
        filter[balancePath] = {
          $gte: amount,
        };
      }

      const updatedWallet = await Wallet.findOneAndUpdate(
        filter,
        {
          $inc: {
            [balancePath]: balanceChange,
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
        const error = new Error(
          "Wallet update failed. Please retry."
        );
        error.statusCode = 409;
        throw error;
      }

      const balanceAfter =
        updatedWallet.balances.get(currency) ?? 0;

      // Create transaction history
      const [transaction] = await Transaction.create(
        [
          {
            user: userId,
            wallet: wallet._id,
            type,
            currency,
            amount,
            balanceBefore,
            balanceAfter,
            description: normalizedDescription,
            idempotencyKey: normalizedKey,
            metadata,
          },
        ],
        { session }
      );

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
