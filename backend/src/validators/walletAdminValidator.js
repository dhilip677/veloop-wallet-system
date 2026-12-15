
import { z } from "zod";

// Validate wallet freeze/unfreeze request
export const walletAdminActionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Reason must contain at least 5 characters")
    .max(500, "Reason cannot exceed 500 characters"),
});
