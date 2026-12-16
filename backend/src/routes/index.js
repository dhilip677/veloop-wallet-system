
import express from "express";

import authRoutes from "./authRoutes.js";
import userRoutes from "./userRoutes.js";
import passwordRoutes from "./passwordRoutes.js";

import walletRoutes from "./walletRoutes.js";
import walletSummaryRoutes from "./walletSummaryRoutes.js";
import walletAdminRoutes from "./walletAdminRoutes.js";

import transactionRoutes from "./transactionRoutes.js";
import payoutRoutes from "./payoutRoutes.js";
import rewardRoutes from "./rewardRoutes.js";

import auditRoutes from "./auditRoutes.js";
import adminDashboardRoutes from "./adminDashboardRoutes.js";
import feedbackRoutes from "./feedbackRoutes.js";

const router = express.Router();

// Authentication APIs
router.use("/auth", authRoutes);
router.use("/auth/password", passwordRoutes);

// User APIs
router.use("/users", userRoutes);

// Wallet APIs
router.use("/wallet", walletRoutes);
router.use("/wallet", walletSummaryRoutes);

// Admin wallet management
router.use("/admin/wallets", walletAdminRoutes);

// Transaction APIs
router.use("/transactions", transactionRoutes);

// Payout APIs
router.use("/payouts", payoutRoutes);

// Reward APIs
router.use("/rewards", rewardRoutes);

// Audit log APIs
router.use("/audit-logs", auditRoutes);

// Admin dashboard APIs
router.use("/admin/dashboard", adminDashboardRoutes);

// Feedback APIs
router.use("/feedback", feedbackRoutes);

export default router;
