
import express from "express";

import {
  getTransactionHistoryController,
  getTransactionByIdController,
} from "../controllers/transactionController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";

import {
  transactionQuerySchema,
} from "../validators/transactionValidator.js";

const router = express.Router();

// Get logged-in user's transaction history
router.get(
  "/",
  authMiddleware,
  validate(transactionQuerySchema, "query"),
  getTransactionHistoryController
);

// Get transaction details by ID
router.get(
  "/:transactionId",
  authMiddleware,
  getTransactionByIdController
);

export default router;
