
import mongoose from "mongoose";

import Wallet from "../models/Wallet.js";
import { createAuditLog } from "./auditService.js";

// Get all user wallets (Admin only)
export const getAllWallets = async ({
  page = 1,
  limit = 10,
}) => {
  const currentPage = Number(page);
  const pageLimit = Number(limit);

  // Validate page
  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    const error = new Error(
      "Page must be a valid positive integer"
    );
    error.statusCode = 400;
    throw error;
  }

  // Validate limit
 // Validate page
if (
  !Number.isSafeInteger(currentPage) ||
  currentPage < 1
) {
  const error = new Error(
    "Page must be a valid positive integer"
  );
  error.statusCode = 400;
  throw error;
}

// Validate limit
if (
  !Number.isSafeInteger(pageLimit) ||
  pageLimit < 1 ||
  pageLimit > 100
) {
  const error = new Error(
    "Limit must be between 1 and 100"
  );
  error.statusCode = 400;
  throw error;
}

// Calculate and validate skip
const skip = (currentPage - 1) * pageLimit;

if (!Number.isSafeInteger(skip)) {
  const error = new Error("Page number is too large");
  error.statusCode = 400;
  throw error;
}

  const [wallets, total] = await Promise.all([
    Wallet.find()
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageLimit)
      .lean(),

    Wallet.countDocuments(),
  ]);

  return {
    wallets,
    pagination: {
      total,
      page: currentPage,
      limit: pageLimit,
      totalPages: Math.ceil(total / pageLimit),
    },
  };
};

// Freeze a user's wallet
export const freezeWallet = async ({
  userId,
  adminId,
  reason,
}) => {
  const session = await mongoose.startSession();

  let updatedWallet;

  try {
    await session.withTransaction(async () => {
      const wallet = await Wallet.findOne({
        user: userId,
      }).session(session);

      if (!wallet) {
        const error = new Error("Wallet not found");
        error.statusCode = 404;
        throw error;
      }

      if (wallet.isFrozen) {
        const error = new Error("Wallet is already frozen");
        error.statusCode = 409;
        throw error;
      }

      updatedWallet = await Wallet.findOneAndUpdate(
        { _id: wallet._id, isFrozen: false },
        {
          $set: { isFrozen: true },
          $inc: { version: 1 },
        },
        {
          new: true,
          session,
          runValidators: true,
        }
      );

      if (!updatedWallet) {
        const error = new Error("Wallet freeze failed");
        error.statusCode = 409;
        throw error;
      }

      await createAuditLog({
        actor: adminId,
        action: "WALLET_FROZEN",
        entityType: "WALLET",
        entityId: wallet._id,
        description: reason,
        metadata: {
          userId: userId.toString(),
        },
        session,
      });
    });

    return updatedWallet;
  } finally {
    await session.endSession();
  }
};

// Unfreeze a user's wallet
export const unfreezeWallet = async ({
  userId,
  adminId,
  reason,
}) => {
  const session = await mongoose.startSession();

  let updatedWallet;

  try {
    await session.withTransaction(async () => {
      const wallet = await Wallet.findOne({
        user: userId,
      }).session(session);

      if (!wallet) {
        const error = new Error("Wallet not found");
        error.statusCode = 404;
        throw error;
      }

      if (!wallet.isFrozen) {
        const error = new Error("Wallet is already active");
        error.statusCode = 409;
        throw error;
      }

      updatedWallet = await Wallet.findOneAndUpdate(
        { _id: wallet._id, isFrozen: true },
        {
          $set: { isFrozen: false },
          $inc: { version: 1 },
        },
        {
          new: true,
          session,
          runValidators: true,
        }
      );

      if (!updatedWallet) {
        const error = new Error("Wallet unfreeze failed");
        error.statusCode = 409;
        throw error;
      }

      await createAuditLog({
        actor: adminId,
        action: "WALLET_UNFROZEN",
        entityType: "WALLET",
        entityId: wallet._id,
        description: reason,
        metadata: {
          userId: userId.toString(),
        },
        session,
      });
    });

    return updatedWallet;
  } finally {
    await session.endSession();
  }
};
