
import { z } from "zod";

export const feedbackSchema = z.object({
  rating: z
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating cannot exceed 5"),

  comments: z
    .string()
    .trim()
    .max(1000, "Comments cannot exceed 1000 characters")
    .optional()
    .default(""),
});
