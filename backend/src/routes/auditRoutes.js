
import express from "express";

import {
  getAuditLogsController,
} from "../controllers/auditController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";

const router = express.Router();

// Admin: Get audit logs
router.get(
  "/",
  authMiddleware,
  adminMiddleware,
  getAuditLogsController
);

export default router;