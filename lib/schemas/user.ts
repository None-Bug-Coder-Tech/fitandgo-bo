import { z } from "zod";

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(120, "Username must be at most 120 characters")
    .regex(/^[A-Za-z0-9._-]+$/, "Use letters, digits, . _ - only"),
  email: z.string().trim().min(1, "Email is required").email("Invalid email"),
  roleIds: z.array(z.string()).min(1, "Select at least one role"),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const assignRoleSchema = z.object({
  userId: z.string().min(1),
  roleId: z.string().min(1, "Select a role"),
});

export type AssignRoleFormValues = z.infer<typeof assignRoleSchema>;
