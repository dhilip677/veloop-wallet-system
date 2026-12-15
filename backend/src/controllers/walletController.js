
import {
  getWallet,
  processWalletTransaction,
} from "../services/walletService.js";

import { TRANSACTION_TYPES } from "../utils/constants.js";

// Get wallet balance
export const getWalletController = async (req, res, next) => {
  try {
    const wallet = await getWallet(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Wallet retrieved successfully",
      data: {
        wallet,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Credit wallet
export const creditWalletController = async (req, res, next) => {
  try {
    const transaction = await processWalletTransaction({
      userId: req.user._id,
      type: TRANSACTION_TYPES.CREDIT,
      ...req.body,
    });

    return res.status(201).json({
      success: true,
      message: "Wallet credited successfully",
      data: {
        transaction,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Debit wallet
export const debitWalletController = async (req, res, next) => {
  try {
    const transaction = await processWalletTransaction({
      userId: req.user._id,
      type: TRANSACTION_TYPES.DEBIT,
      ...req.body,
    });

    return res.status(200).json({
      success: true,
      message: "Wallet debited successfully",
      data: {
        transaction,
      },
    });
  } catch (error) {
    next(error);
  }
};
