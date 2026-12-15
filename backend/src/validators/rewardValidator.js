
import { z } from "zod";

import { WALLET_CURRENCIES } from "../utils/constants.js";

// Validate reward credit request
export const rewardCreditSchema = z.object({
  currency: z.enum(WALLET_CURRENCIES, {
    error: "Invalid reward currency",
  }),

  amount: z
    .number()
    .finite("Reward amount must be a valid number")
    .positive("Reward amount must be greater than zero")
    .max(1000000000, "Reward amount exceeds the allowed limit"),

  rewardReason: z
    .string()
    .trim()
    .min(3, "Reward reason must contain at least 3 characters")
    .max(500, "Reward reason cannot exceed 500 characters"),

  reference: z
    .string()
    .trim()
    .min(1, "Reference cannot be empty")
    .max(100, "Reference cannot exceed 100 characters")
    .optional(),

  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key must contain at least 8 characters")
    .max(100, "Idempotency key cannot exceed 100 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Idempotency key contains invalid characters"
    ),
});
