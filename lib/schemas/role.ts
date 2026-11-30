import { z } from "zod";

export const createBackofficeRoleSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  permissionIds: z
    .array(z.string())
    .min(1, "Select at least one permission"),
});

export type CreateBackofficeRoleFormValues = z.infer<
  typeof createBackofficeRoleSchema
>;

export const createPlanRoleSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  permissionIds: z
    .array(z.string())
    .min(1, "Select at least one permission"),
});

export type CreatePlanRoleFormValues = z.infer<typeof createPlanRoleSchema>;

export const updatePermissionsSchema = z.object({
  roleId: z.string().min(1),
  permissionIds: z
    .array(z.string())
    .min(1, "Select at least one permission"),
});

export type UpdatePermissionsFormValues = z.infer<
  typeof updatePermissionsSchema
>;
