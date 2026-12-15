
import express from "express";

import {
  getProfileController,
  updateProfileController,
} from "../controllers/userController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";

import {
  updateProfileSchema,
} from "../validators/userValidator.js";

const router = express.Router();

// Get logged-in user's profile
router.get(
  "/profile",
  authMiddleware,
  getProfileController
);

// Update logged-in user's profile
router.patch(
  "/profile",
  authMiddleware,
  validate(updateProfileSchema),
  updateProfileController
);

export default router;
