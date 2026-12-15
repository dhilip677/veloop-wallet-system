
import { z } from "zod";

// Validate password change request
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required")
      .max(72, "Current password is too long"),

    newPassword: z
      .string()
      .min(8, "New password must contain at least 8 characters")
      .max(72, "New password is too long")
      .regex(
        /[A-Z]/,
        "New password must contain an uppercase letter"
      )
      .regex(
        /[a-z]/,
        "New password must contain a lowercase letter"
      )
      .regex(
        /[0-9]/,
        "New password must contain a number"
      ),
  })
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }
  );
