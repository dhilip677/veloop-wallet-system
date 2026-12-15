
import { z } from "zod";
import {
  WALLET_CURRENCIES,
  TRANSACTION_TYPES,
  TRANSACTION_STATUS,
} from "../utils/constants.js";

export const transactionQuerySchema = z.object({
  page: z
    .string()
    .regex(/^[1-9]\d*$/, "Page must be a positive integer")
    .optional(),

  limit: z
    .string()
    .regex(/^[1-9]\d*$/, "Limit must be a positive integer")
    .refine((value) => Number(value) <= 100, {
      message: "Limit cannot exceed 100",
    })
    .optional(),

  currency: z.enum(WALLET_CURRENCIES).optional(),

  type: z.enum(Object.values(TRANSACTION_TYPES)).optional(),

  status: z.enum(Object.values(TRANSACTION_STATUS)).optional(),
});
