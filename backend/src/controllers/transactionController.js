
import mongoose from "mongoose";

import {
  getTransactionHistory,
  getTransactionById,
} from "../services/transactionService.js";

// Get transaction history
export const getTransactionHistoryController = async (
  req,
  res,
  next
) => {
  try {
    const {
      page,
      limit,
      currency,
      type,
      status,
    } = req.validatedQuery;

    const result = await getTransactionHistory({
      userId: req.user._id,
      page,
      limit,
      currency,
      type,
      status,
    });

    return res.status(200).json({
      success: true,
      message: "Transaction history retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Get transaction details by ID
export const getTransactionByIdController = async (
  req,
  res,
  next
) => {
  try {
    const { transactionId } = req.params;

    if (!mongoose.isValidObjectId(transactionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID",
      });
    }

    const transaction = await getTransactionById({
      userId: req.user._id,
      transactionId,
    });

    return res.status(200).json({
      success: true,
      message: "Transaction details retrieved successfully",
      data: {
        transaction,
      },
    });
  } catch (error) {
    next(error);
  }
};
