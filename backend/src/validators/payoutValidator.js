
import { z } from "zod";

import { WALLET_CURRENCIES } from "../utils/constants.js";

const payoutMethods = [
  "UPI",
  "PAYPAL",
  "AMAZON_GIFT_CARD",
  "GOOGLE_PLAY_GIFT_CARD",
];

export const createPayoutSchema = z
  .object({
    currency: z.enum(WALLET_CURRENCIES, {
      error: "Invalid wallet currency",
    }),

    amount: z
      .number()
      .finite("Amount must be a valid number")
      .positive("Payout amount must be greater than zero")
      .max(1000000000, "Payout amount exceeds the allowed limit"),

    paymentMethod: z
      .string()
      .trim()
      .pipe(
        z.enum(payoutMethods, {
          error: "Invalid payout method",
        })
      ),

    paymentDetails: z
      .record(z.string(), z.unknown())
      .refine(
        (details) => Object.keys(details).length > 0,
        "Payment details are required"
      ),

    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Idempotency key must contain at least 8 characters")
      .max(100, "Idempotency key cannot exceed 100 characters")
      .regex(
        /^[a-zA-Z0-9_-]+$/,
        "Idempotency key contains invalid characters"
      ),
  })
  .superRefine((data, ctx) => {
    let requiredField;

    if (data.paymentMethod === "UPI") {
      requiredField = "upiId";

      const upiId = data.paymentDetails.upiId;

      if (
        typeof upiId !== "string" ||
        !/^[\w.-]+@[\w.-]+$/.test(upiId.trim())
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["paymentDetails", "upiId"],
          message: "Valid UPI ID is required",
        });
      }
    }

    if (data.paymentMethod === "PAYPAL") {
      requiredField = "email";

      const email = data.paymentDetails.email;

      if (
        typeof email !== "string" ||
        !z.string().email().safeParse(email.trim()).success
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["paymentDetails", "email"],
          message: "Valid PayPal email is required",
        });
      }
    }

    if (
      data.paymentMethod === "AMAZON_GIFT_CARD" ||
      data.paymentMethod === "GOOGLE_PLAY_GIFT_CARD"
    ) {
      requiredField = "giftCardEmail";

      const giftCardEmail = data.paymentDetails.giftCardEmail;

      if (
        typeof giftCardEmail !== "string" ||
        !z.string().email().safeParse(giftCardEmail.trim()).success
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["paymentDetails", "giftCardEmail"],
          message: "Valid gift card email is required",
        });
      }
    }

    const allowedFields = [requiredField];

    for (const field of Object.keys(data.paymentDetails)) {
      if (!allowedFields.includes(field)) {
        ctx.addIssue({
          code: "custom",
          path: ["paymentDetails", field],
          message: "Unexpected payment detail field",
        });
      }
    }
  });

export const updatePayoutStatusSchema = z.object({
  status: z.enum(
    ["APPROVED", "REJECTED", "PROCESSING", "COMPLETED", "FAILED"],
    {
      error: "Invalid payout status",
    }
  ),

  failureReason: z
    .string()
    .trim()
    .min(1, "Failure reason cannot be empty")
    .max(500, "Failure reason cannot exceed 500 characters")
    .optional(),
});

// Admin payout listing query validation
export const payoutQuerySchema = z.object({
  status: z
    .enum(
      ["PENDING", "APPROVED", "PROCESSING", "COMPLETED", "REJECTED", "FAILED"],
      {
        error: "Invalid payout status filter",
      }
    )
    .optional(),

  page: z
    .string()
    .regex(/^[1-9]\d*$/, "Page must be a positive integer")
    .transform(Number)
    .optional()
    .default("1"),

  limit: z
    .string()
    .regex(/^[1-9]\d*$/, "Limit must be a positive integer")
    .transform(Number)
    .refine((value) => value <= 100, "Limit cannot exceed 100")
    .optional()
    .default("10"),
});
