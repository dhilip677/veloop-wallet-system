
import express from "express";
import {
  getPayoutOptions,
} from "../controllers/payoutOptionController.js";
import authMiddleware from "../middleware/authMiddleware.js";
const router = express.Router();

router.get("/", authMiddleware, getPayoutOptions);
export default router;
