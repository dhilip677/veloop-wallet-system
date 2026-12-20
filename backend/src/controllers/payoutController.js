
import mongoose from "mongoose";

import {
  createPayout,
  getUserPayouts,
  getAllPayouts,
  updatePayoutStatus,
} from "../services/payoutService.js";

// Create payout request
export const createPayoutController = async (req, res, next) => {
  try {
    const payout = await createPayout({
      userId: req.user._id,
      payoutOptionId: req.body.payoutOptionId,
      paymentMethod: req.body.paymentMethod,
      paymentDetails: req.body.paymentDetails,
      idempotencyKey: req.body.idempotencyKey,
    });

    return res.status(201).json({
      success: true,
      message: "Payout request created successfully",
      data: {
        payout: {
          id: payout._id,
          payoutOption: payout.payoutOption,
          currency: payout.currency,
          amount: payout.amount,
          payoutAmount: payout.payoutAmount,
          paymentMethod: payout.paymentMethod,
          status: payout.status,
          createdAt: payout.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get logged-in user's payout history
export const getUserPayoutsController = async (req, res, next) => {
  try {
    const payouts = await getUserPayouts(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Payout history retrieved successfully",
      data: {
        payouts,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get all payout requests (Admin)
export const getAllPayoutsController = async (req, res, next) => {
  try {

  const { status, page, limit } = req.validatedQuery;

const result = await getAllPayouts({
  status,
  page,
  limit,
});
    return res.status(200).json({
      success: true,
      message: "Payout requests retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Update payout status (Admin)
export const updatePayoutStatusController = async (
  req,
  res,
  next
) => {
  try {
    const { payoutId } = req.params;
    const { status, failureReason } = req.body;

    if (!mongoose.isValidObjectId(payoutId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payout ID",
      });
    }

    const payout = await updatePayoutStatus({
      payoutId,
      status,
      adminId: req.user._id,
      failureReason,
    });

    return res.status(200).json({
      success: true,
      message: "Payout status updated successfully",
      data: {
        payout: {
          id: payout._id,
          status: payout.status,
          failureReason: payout.failureReason,
          processedAt: payout.processedAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
