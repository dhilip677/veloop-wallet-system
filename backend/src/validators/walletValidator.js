
import { z } from "zod";
import { WALLET_CURRENCIES } from "../utils/constants.js";

// Validate wallet currency
export const currencySchema = z.object({
  currency: z.enum(WALLET_CURRENCIES, {
    error: "Invalid wallet currency",
  }),
});

// Validate wallet credit/debit request
export const walletTransactionSchema = z.object({
  userId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID")
    .optional(),

  currency: z.enum(WALLET_CURRENCIES, {
    error: "Invalid wallet currency",
  }),

  amount: z
    .number()
    .finite("Amount must be a valid number")
    .positive("Amount must be greater than zero")
    .max(1000000000, "Amount exceeds the allowed limit"),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),

  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key is too short")
    .max(100, "Idempotency key is too long")
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Idempotency key can contain only letters, numbers, underscores and hyphens"
    )
    .optional(),
});
