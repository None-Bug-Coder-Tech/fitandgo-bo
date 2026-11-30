import { z } from "zod";

export const createDiscountSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  percentage: z
    .number({ error: "Percentage required" })
    .gt(0, "Must be greater than 0")
    .max(100, "Cannot exceed 100"),
});

export type CreateDiscountFormValues = z.infer<typeof createDiscountSchema>;
