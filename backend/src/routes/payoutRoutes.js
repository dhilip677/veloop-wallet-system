
import express from "express";

import {
  createPayoutController,
  getUserPayoutsController,
  getAllPayoutsController,
  updatePayoutStatusController,
} from "../controllers/payoutController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import adminMiddleware from "../middleware/adminMiddleware.js";
import validate from "../middleware/validate.js";

import {
  createPayoutSchema,
  updatePayoutStatusSchema,
  payoutQuerySchema,
} from "../validators/payoutValidator.js";

const router = express.Router();

router.post(
  "/",
  authMiddleware,
  validate(createPayoutSchema),
  createPayoutController
);

router.get(
  "/my",
  authMiddleware,
  getUserPayoutsController
);

router.get(
  "/",
  authMiddleware,
  adminMiddleware,
  validate(payoutQuerySchema, "query"),
  getAllPayoutsController
);

router.patch(
  "/:payoutId/status",
  authMiddleware,
  adminMiddleware,
  validate(updatePayoutStatusSchema),
  updatePayoutStatusController
);

export default router;
