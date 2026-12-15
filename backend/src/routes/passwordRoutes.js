
import express from "express";

import {
  changePasswordController,
} from "../controllers/passwordController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";

import {
  changePasswordSchema,
} from "../validators/passwordValidator.js";

const router = express.Router();

// Change logged-in user's password
router.patch(
  "/change",
  authMiddleware,
  validate(changePasswordSchema),
  changePasswordController
);

export default router;
