
import mongoose from "mongoose";

import {
  creditReward,
  getUserRewardHistory,
} from "../services/rewardService.js";

// Credit reward to a user (Admin only)
export const creditRewardController = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Validate user ID
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    // Ensure authenticated admin is available
    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Credit reward
    const transaction = await creditReward({
      userId,
      actorId: req.user._id,
      ...req.body,
    });

    return res.status(201).json({
      success: true,
      message: "Reward credited successfully",
      data: {
        transaction: {
          id: transaction._id,
          user: transaction.user,
          currency: transaction.currency,
          amount: transaction.amount,
          type: transaction.type,
          status: transaction.status,
          description: transaction.description,
          createdAt: transaction.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// Get reward history for logged-in user
export const getMyRewardsController = async (req, res, next) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const rewards = await getUserRewardHistory(req.user._id);

    return res.status(200).json({
      success: true,
      message: "Reward history retrieved successfully",
      data: {
        rewards,
      },
    });
  } catch (error) {
    next(error);
  }
};
