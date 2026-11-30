import { z } from "zod";

export const planPriceRowSchema = z.object({
  durationInMonths: z
    .number({ error: "Months required" })
    .int("Whole months only")
    .min(1, "At least 1 month"),
  price: z
    .number({ error: "Price required" })
    .min(0, "Price cannot be negative"),
  currency: z
    .string()
    .trim()
    .min(1, "Currency required")
    .max(8, "Currency too long"),
  active: z.boolean(),
});

export const createPlanSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Code is required")
    .max(64, "Code too long"),
  name: z.string().trim().min(1, "Name is required").max(200),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  planRoleId: z.string().min(1, "Select a plan role"),
  trialDays: z
    .number({ error: "Trial days required" })
    .int("Whole days only")
    .min(0, "Cannot be negative"),
  paymentRequired: z.boolean(),
  active: z.boolean(),
  pricing: z
    .array(planPriceRowSchema)
    .min(1, "Add at least one price row"),
});

export type CreatePlanFormValues = z.infer<typeof createPlanSchema>;

export const attachDiscountSchema = z.object({
  planId: z.string().min(1),
  discountId: z.string().min(1, "Select a discount"),
});

export type AttachDiscountFormValues = z.infer<typeof attachDiscountSchema>;
