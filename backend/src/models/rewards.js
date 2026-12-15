
import express from "express";

import {
  creditRewardController,
  getMyRewardsController,
} from "../controllers/rewardController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validate from "../middleware/validate.js";

import {
  rewardCreditSchema,
} from "../validators/rewardValidator.js";

const router = express.Router();

// Get logged-in user's reward history
router.get(
  "/my",
  authMiddleware,
  getMyRewardsController
);

// Admin: Credit reward to a specific user
router.post(
  "/:userId/credit",
  authMiddleware,
  adminMiddleware,
  validate(rewardCreditSchema),
  creditRewardController
);

export default router;
