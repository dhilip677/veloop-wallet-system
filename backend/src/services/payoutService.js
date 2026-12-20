
import mongoose from "mongoose";
import { isDeepStrictEqual } from "node:util";

import Wallet from "../models/Wallet.js";
import Payout from "../models/Payout.js";
import Transaction from "../models/Transaction.js";
import PayoutOption from "../models/PayoutOption.js";
import { createAuditLog } from "./auditService.js";

import {
  PAYOUT_STATUS,
  TRANSACTION_TYPES,
  TRANSACTION_STATUS,
  WALLET_CURRENCIES,
} from "../utils/constants.js";

// Find an existing payout after a simultaneous request
const findExistingPayoutWithRetry = async ({
  userId,
  idempotencyKey,
  currency,
  amount,
  payoutOptionId,
  payoutAmount,
  paymentMethod,
  paymentDetails,
}) => {
  const maxAttempts = 10;
  const retryDelay = 100;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const existingPayout = await Payout.findOne({
      user: userId,
      idempotencyKey,
    }).select("+paymentDetails");

    if (existingPayout) {
      const sameRequest =
        existingPayout.currency === currency &&
        existingPayout.amount === amount &&
        existingPayout.payoutAmount === payoutAmount &&
        existingPayout.payoutOption?.toString() ===
          payoutOptionId.toString() &&
        existingPayout.paymentMethod === paymentMethod &&
        isDeepStrictEqual(
          existingPayout.paymentDetails,
          paymentDetails
        );

      if (!sameRequest) {
        const error = new Error(
          "Idempotency key was already used with different payout details"
        );
        error.statusCode = 409;
        throw error;
      }

      return existingPayout;
    }

    if (attempt < maxAttempts - 1) {
      await new Promise((resolve) =>
        setTimeout(resolve, retryDelay)
      );
    }
  }

  return null;
};

// Validate existing payout request
const validateExistingPayout = ({
  existingPayout,
  currency,
  amount,
  payoutOptionId,
  payoutAmount,
  paymentMethod,
  paymentDetails,
}) => {
  const sameRequest =
    existingPayout.currency === currency &&
    existingPayout.amount === amount &&
    existingPayout.payoutAmount === payoutAmount &&
    existingPayout.payoutOption?.toString() ===
      payoutOptionId.toString() &&
    existingPayout.paymentMethod === paymentMethod &&
    isDeepStrictEqual(
      existingPayout.paymentDetails,
      paymentDetails
    );

  if (!sameRequest) {
    const error = new Error(
      "Idempotency key was already used with different payout details"
    );
    error.statusCode = 409;
    throw error;
  }

  return existingPayout;
};

// Create a new payout request with idempotency protection
export const createPayout = async ({
  userId,
  payoutOptionId,
  paymentMethod,
  paymentDetails,
  idempotencyKey,
}) => {
  if (!mongoose.isValidObjectId(payoutOptionId)) {
    const error = new Error("Invalid payout option");
    error.statusCode = 400;
    throw error;
  }

  if (
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim()
  ) {
    const error = new Error("Idempotency key is required");
    error.statusCode = 400;
    throw error;
  }

  if (
    typeof paymentMethod !== "string" ||
    !paymentMethod.trim()
  ) {
    const error = new Error("Payment method is required");
    error.statusCode = 400;
    throw error;
  }

  const payoutOption = await PayoutOption.findOne({
    _id: payoutOptionId,
    active: true,
  }).lean();

  if (!payoutOption) {
    const error = new Error(
      "Payout option not found or inactive"
    );
    error.statusCode = 400;
    throw error;
  }

  const normalizedPaymentMethod =
    paymentMethod.trim().toUpperCase();

  if (normalizedPaymentMethod !== payoutOption.method) {
    const error = new Error(
      "Payout method does not match the selected payout option"
    );
    error.statusCode = 400;
    throw error;
  }

  const currency = payoutOption.currency;
  const amount = payoutOption.requiredAmount;
  const payoutAmount = payoutOption.payoutAmount;
  const normalizedKey = idempotencyKey.trim();

  if (!WALLET_CURRENCIES.includes(currency)) {
    const error = new Error("Invalid wallet currency");
    error.statusCode = 400;
    throw error;
  }

  const session = await mongoose.startSession();
  let payout;

  try {
    await session.withTransaction(async () => {
      // Check duplicate request inside transaction
      const existing = await Payout.findOne({
        user: userId,
        idempotencyKey: normalizedKey,
      })
        .select("+paymentDetails")
        .session(session);

      if (existing) {
        payout = validateExistingPayout({
          existingPayout: existing,
          currency,
          amount,
          payoutOptionId,
          payoutAmount,
          paymentMethod: normalizedPaymentMethod,
          paymentDetails,
        });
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

      const balanceBefore =
        wallet.balances.get(currency) ?? 0;

      if (balanceBefore < amount) {
        const error = new Error(
          "Insufficient wallet balance"
        );
        error.statusCode = 400;
        throw error;
      }

      // Atomically reserve payout amount
      const balancePath = `balances.${currency}`;

      const updatedWallet = await Wallet.findOneAndUpdate(
        {
          _id: wallet._id,
          user: userId,
          isFrozen: false,
          [balancePath]: { $gte: amount },
        },
        {
          $inc: {
            [balancePath]: -amount,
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
          "Wallet balance changed. Please retry."
        );
        error.statusCode = 409;
        throw error;
      }

      const balanceAfter =
        updatedWallet.balances.get(currency) ?? 0;

      // Create pending payout
      const [createdPayout] = await Payout.create(
        [
          {
            user: userId,
            wallet: wallet._id,
            payoutOption: payoutOptionId,
            currency,
            amount,
            payoutAmount,
            paymentMethod: normalizedPaymentMethod,
            paymentDetails,
            idempotencyKey: normalizedKey,
            status: PAYOUT_STATUS.PENDING,
          },
        ],
        { session }
      );

      // Record wallet debit
      await Transaction.create(
        [
          {
            user: userId,
            wallet: wallet._id,
            type: TRANSACTION_TYPES.DEBIT,
            currency,
            amount,
            balanceBefore,
            balanceAfter,
            status: TRANSACTION_STATUS.COMPLETED,
            reference: createdPayout._id.toString(),
            description: "Amount reserved for payout",
            metadata: {
              source: "PAYOUT",
            },
          },
        ],
        { session }
      );

      // Record payout creation audit log
      await createAuditLog({
        actor: userId,
        action: "PAYOUT_CREATED",
        entityType: "PAYOUT",
        entityId: createdPayout._id,
        description: "User created a payout request",
        metadata: {
          userId,
          amount,
          currency,
          payoutAmount,
          payoutOption: payoutOptionId,
          paymentMethod: normalizedPaymentMethod,
        },
        session,
      });

      payout = createdPayout;
    });

    return payout;
  } catch (error) {
    // Handle simultaneous requests using the same idempotency key
    const isConcurrencyError =
      error.code === 11000 ||
      error.code === 112 ||
      error.message === "Insufficient wallet balance" ||
      error.message ===
        "Wallet balance changed. Please retry." ||
      error.hasErrorLabel?.("TransientTransactionError");

    if (isConcurrencyError) {
      const duplicatePayout =
        await findExistingPayoutWithRetry({
          userId,
          idempotencyKey: normalizedKey,
          currency,
          amount,
          payoutOptionId,
          payoutAmount,
          paymentMethod: normalizedPaymentMethod,
          paymentDetails,
        });

      if (duplicatePayout) {
        return duplicatePayout;
      }
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

// Get payout history for a user
export const getUserPayouts = async (userId) => {
  return Payout.find({ user: userId })
    .select(
      "payoutOption currency amount payoutAmount status paymentMethod reference failureReason processedAt createdAt updatedAt"
    )
    .populate(
      "payoutOption",
      "name method payoutAmount requiredAmount"
    )
    .sort({ createdAt: -1, _id: -1 })
    .lean();
};

// Get all payouts for admin
export const getAllPayouts = async ({
  status,
  page = 1,
  limit = 10,
}) => {
  const currentPage = Math.max(1, Number(page) || 1);

  const pageSize = Math.min(
    100,
    Math.max(1, Number(limit) || 10)
  );

  const filter = {};

  if (status) {
    filter.status = status;
  }

  const [payouts, totalPayouts] = await Promise.all([
    Payout.find(filter)
      .select("-paymentDetails -idempotencyKey -__v")
      .populate("user", "name email")
      .populate(
        "payoutOption",
        "name method payoutAmount requiredAmount"
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize)
      .lean(),

    Payout.countDocuments(filter),
  ]);

  return {
    payouts,
    pagination: {
      currentPage,
      pageSize,
      totalPayouts,
      totalPages: Math.ceil(totalPayouts / pageSize),
    },
  };
};

// Update payout status by admin
export const updatePayoutStatus = async ({
  payoutId,
  status,
  adminId,
  failureReason,
}) => {
  const session = await mongoose.startSession();

  let updatedPayout;

  try {
    await session.withTransaction(async () => {
      const payout = await Payout.findById(
        payoutId
      ).session(session);

      if (!payout) {
        const error = new Error("Payout not found");
        error.statusCode = 404;
        throw error;
      }

      const oldStatus = payout.status;

      const allowedTransitions = {
        [PAYOUT_STATUS.PENDING]: [
          PAYOUT_STATUS.APPROVED,
          PAYOUT_STATUS.REJECTED,
        ],
        [PAYOUT_STATUS.APPROVED]: [
          PAYOUT_STATUS.PROCESSING,
          PAYOUT_STATUS.REJECTED,
        ],
        [PAYOUT_STATUS.PROCESSING]: [
          PAYOUT_STATUS.COMPLETED,
          PAYOUT_STATUS.FAILED,
        ],
        [PAYOUT_STATUS.COMPLETED]: [],
        [PAYOUT_STATUS.REJECTED]: [],
        [PAYOUT_STATUS.FAILED]: [],
      };

      if (!allowedTransitions[oldStatus]?.includes(status)) {
        const error = new Error(
          `Cannot change payout from ${oldStatus} to ${status}`
        );
        error.statusCode = 409;
        throw error;
      }

      // Conditional update prevents duplicate status processing
      const statusUpdate = await Payout.updateOne(
        {
          _id: payoutId,
          status: oldStatus,
        },
        {
          $set: {
            status,
            processedBy: adminId,
            processedAt: new Date(),
            failureReason:
              status === PAYOUT_STATUS.REJECTED ||
              status === PAYOUT_STATUS.FAILED
                ? failureReason ||
                  "Payout was not completed"
                : null,
          },
        },
        { session }
      );

      if (statusUpdate.modifiedCount !== 1) {
        const error = new Error(
          "Payout status changed by another request. Please retry."
        );
        error.statusCode = 409;
        throw error;
      }

      // Refund rejected or failed payouts
      if (
        status === PAYOUT_STATUS.REJECTED ||
        status === PAYOUT_STATUS.FAILED
      ) {
        const wallet = await Wallet.findById(
          payout.wallet
        ).session(session);

        if (!wallet) {
          const error = new Error(
            "Wallet not found for refund"
          );
          error.statusCode = 404;
          throw error;
        }

        const balanceBefore =
          wallet.balances.get(payout.currency) ?? 0;

        const balancePath = `balances.${payout.currency}`;

        const updatedWallet = await Wallet.findOneAndUpdate(
          {
            _id: wallet._id,
          },
          {
            $inc: {
              [balancePath]: payout.amount,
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
          const error = new Error("Wallet refund failed");
          error.statusCode = 500;
          throw error;
        }

        const balanceAfter =
          updatedWallet.balances.get(payout.currency) ?? 0;

        await Transaction.create(
          [
            {
              user: payout.user,
              wallet: payout.wallet,
              type: TRANSACTION_TYPES.CREDIT,
              currency: payout.currency,
              amount: payout.amount,
              balanceBefore,
              balanceAfter,
              status: TRANSACTION_STATUS.COMPLETED,
              reference: payout._id.toString(),
              description: "Payout refund",
              metadata: {
                source: "PAYOUT_REFUND",
              },
            },
          ],
          { session }
        );
      }

      // Record admin action
      await createAuditLog({
        actor: adminId,
        action: "PAYOUT_STATUS_UPDATED",
        entityType: "PAYOUT",
        entityId: payout._id,
        description:
          `Payout status changed from ${oldStatus} to ${status}`,
        metadata: {
          oldStatus,
          newStatus: status,
          amount: payout.amount,
          payoutAmount: payout.payoutAmount,
          payoutOption: payout.payoutOption,
          currency: payout.currency,
          failureReason:
            status === PAYOUT_STATUS.REJECTED ||
            status === PAYOUT_STATUS.FAILED
              ? failureReason ||
                "Payout was not completed"
              : null,
        },
        session,
      });

      updatedPayout = await Payout.findById(
        payoutId
      ).session(session);
    });

    return updatedPayout;
  } finally {
    await session.endSession();
  }
};
