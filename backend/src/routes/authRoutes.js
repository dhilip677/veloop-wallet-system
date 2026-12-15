
import express from "express";

import {
  registerController,
  loginController,
} from "../controllers/authController.js";

import validate from "../middleware/validate.js";
import authRateLimit from "../middleware/authRateLimit.js";

import {
  registerSchema,
  loginSchema,
} from "../validators/authValidator.js";

const router = express.Router();

// User registration
router.post(
  "/register",
  authRateLimit,
  validate(registerSchema),
  registerController
);

// User login
router.post(
  "/login",
  authRateLimit,
  validate(loginSchema),
  loginController
);

export default router;
