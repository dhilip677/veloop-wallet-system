
import express from "express";

import {
  getAdminDashboardController,
} from "../controllers/adminDashboardController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Admin: Get dashboard statistics
router.get(
  "/",
  authMiddleware,
  adminMiddleware,
  getAdminDashboardController
);

export default router;
