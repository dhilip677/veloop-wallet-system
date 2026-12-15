
import express from "express";

import {
  getWalletSummaryController,
} from "../controllers/walletSummaryController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Get logged-in user's wallet summary
router.get(
  "/summary",
  authMiddleware,
  getWalletSummaryController
);

export default router;
