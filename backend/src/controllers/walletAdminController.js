
import mongoose from "mongoose";

import {
  getAllWallets,
  freezeWallet,
  unfreezeWallet,
} from "../services/walletAdminService.js";

// Get all user wallets (Admin only)
export const getAllWalletsController = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const result = await getAllWallets({
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      message: "Wallets retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Freeze user wallet (Admin only)
export const freezeWalletController = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const wallet = await freezeWallet({
      userId,
      adminId: req.user._id,
      reason,
    });

    return res.status(200).json({
      success: true,
      message: "User wallet frozen successfully",
      data: {
        wallet: {
          id: wallet._id,
          user: wallet.user,
          isFrozen: wallet.isFrozen,
          version: wallet.version,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Unfreeze user wallet (Admin only)
export const unfreezeWalletController = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const wallet = await unfreezeWallet({
      userId,
      adminId: req.user._id,
      reason,
    });

    return res.status(200).json({
      success: true,
      message: "User wallet unfrozen successfully",
      data: {
        wallet: {
          id: wallet._id,
          user: wallet.user,
          isFrozen: wallet.isFrozen,
          version: wallet.version,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
