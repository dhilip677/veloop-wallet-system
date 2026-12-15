
import Transaction from "../models/Transaction.js";

import {
  WALLET_CURRENCIES,
  TRANSACTION_TYPES,
  TRANSACTION_STATUS,
} from "../utils/constants.js";

// Get user's transaction history
export const getTransactionHistory = async ({
  userId,
  page = 1,
  limit = 10,
  currency,
  type,
  status,
}) => {
  const currentPage = Number(page);
  const pageSize = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    const error = new Error("Invalid page number");
    error.statusCode = 400;
    throw error;
  }

  if (
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    const error = new Error("Invalid page limit");
    error.statusCode = 400;
    throw error;
  }

  if (currency && !WALLET_CURRENCIES.includes(currency)) {
    const error = new Error("Invalid wallet currency");
    error.statusCode = 400;
    throw error;
  }

  if (
    type &&
    !Object.values(TRANSACTION_TYPES).includes(type)
  ) {
    const error = new Error("Invalid transaction type");
    error.statusCode = 400;
    throw error;
  }

  if (
    status &&
    !Object.values(TRANSACTION_STATUS).includes(status)
  ) {
    const error = new Error("Invalid transaction status");
    error.statusCode = 400;
    throw error;
  }

  const skip = (currentPage - 1) * pageSize;

  if (!Number.isSafeInteger(skip)) {
    const error = new Error("Page number is too large");
    error.statusCode = 400;
    throw error;
  }

  const filter = {
    user: userId,
  };

  if (currency) {
    filter.currency = currency;
  }

  if (type) {
    filter.type = type;
  }

  if (status) {
    filter.status = status;
  }

  const [transactions, totalTransactions] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),

    Transaction.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(
    totalTransactions / pageSize
  );

  return {
    transactions,
    pagination: {
      currentPage,
      pageSize,
      totalTransactions,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
    },
  };
};

// Get transaction by ID
export const getTransactionById = async ({
  userId,
  transactionId,
}) => {
  const transaction = await Transaction.findOne({
    _id: transactionId,
    user: userId,
  }).lean();

  if (!transaction) {
    const error = new Error("Transaction not found");
    error.statusCode = 404;
    throw error;
  }

  return transaction;
};
