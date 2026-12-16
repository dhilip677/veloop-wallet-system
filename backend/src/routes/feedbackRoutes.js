
import express from "express";
import rateLimit from "express-rate-limit";

import {
  submitFeedbackController,
} from "../controllers/feedbackController.js";

import validate from "../middleware/validate.js";
import { feedbackSchema } from "../validators/feedbackValidator.js";

const router = express.Router();

const feedbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many feedback submissions. Please try again later.",
  },
});

// Public feedback submission
router.post(
  "/",
  feedbackLimiter,
  validate(feedbackSchema, "body"),
  submitFeedbackController
);

export default router;
