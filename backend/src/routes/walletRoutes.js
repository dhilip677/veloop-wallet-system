
import express from "express";

import {
  getWalletController,
  creditWalletController,
  debitWalletController,
} from "../controllers/walletController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validate from "../middleware/validate.js";

import {
  walletTransactionSchema,
} from "../validators/walletValidator.js";

const router = express.Router();

// User: Get own wallet
router.get(
  "/",
  authMiddleware,
  getWalletController
);

// Admin: Credit wallet
router.post(
  "/credit",
  authMiddleware,
  adminMiddleware,
  validate(walletTransactionSchema),
  creditWalletController
);

// Admin: Debit wallet
router.post(
  "/debit",
  authMiddleware,
  adminMiddleware,
  validate(walletTransactionSchema),
  debitWalletController
);

export default router;
