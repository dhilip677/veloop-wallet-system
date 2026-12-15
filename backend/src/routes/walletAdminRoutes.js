
import express from "express";

import {
  getAllWalletsController,
  freezeWalletController,
  unfreezeWalletController,
} from "../controllers/walletAdminController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validate from "../middleware/validate.js";

import {
  walletAdminActionSchema,
} from "../validators/walletAdminValidator.js";

const router = express.Router();

// Admin: Get all user wallets
router.get(
  "/",
  authMiddleware,
  adminMiddleware,
  getAllWalletsController
);

// Admin: Freeze user wallet
router.patch(
  "/:userId/freeze",
  authMiddleware,
  adminMiddleware,
  validate(walletAdminActionSchema),
  freezeWalletController
);

// Admin: Unfreeze user wallet
router.patch(
  "/:userId/unfreeze",
  authMiddleware,
  adminMiddleware,
  validate(walletAdminActionSchema),
  unfreezeWalletController
);

export default router;
