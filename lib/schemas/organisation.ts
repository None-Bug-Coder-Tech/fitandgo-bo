import { z } from "zod";
import {
  DOMAIN_NAME_PATTERN,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/config";
import { RESERVED_DOMAIN_NAMES } from "@/lib/types";

export const createOrganisationSchema = z.object({
  name: z.string().trim().min(1, "Gym name is required").max(200),
  domainName: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Domain is required")
    .regex(DOMAIN_NAME_PATTERN, "Use a lowercase DNS label (letters, digits, hyphen)")
    .refine(
      (d) => !(RESERVED_DOMAIN_NAMES as readonly string[]).includes(d),
      { message: "admin and www are reserved. Choose another subdomain." }
    ),
  email: z.string().trim().min(1, "Owner email is required").email("Invalid email"),
  username: z.string().trim().optional(),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `At least ${MIN_PASSWORD_LENGTH} characters`)
    .max(MAX_PASSWORD_LENGTH, `At most ${MAX_PASSWORD_LENGTH} characters`),
  address: z.string().trim().min(1, "Address is required").max(500),
  planId: z.string().min(1, "Select a plan"),
  planPriceId: z.string().min(1, "Select a plan price"),
});

export type CreateOrganisationFormValues = z.infer<
  typeof createOrganisationSchema
>;

export const changeSubscriptionSchema = z.object({
  organisationId: z.string().trim().min(1, "Organisation ID is required"),
  planId: z.string().min(1, "Select a plan"),
  planPriceId: z.string().min(1, "Select a plan price"),
});

export type ChangeSubscriptionFormValues = z.infer<
  typeof changeSubscriptionSchema
>;
