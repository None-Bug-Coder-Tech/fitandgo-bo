import { z } from "zod";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/config";

export const identifySchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(120, "Username must be at most 120 characters")
    .regex(
      /^[A-Za-z0-9._-]+$/,
      "Use letters, digits, . _ - only"
    ),
});

export type IdentifyFormValues = z.infer<typeof identifySchema>;

export const loginPasswordSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export type LoginPasswordFormValues = z.infer<typeof loginPasswordSchema>;

/** Single-screen sign-in (username + password together). */
export const signInSchema = z.object({
  username: identifySchema.shape.username,
  password: z.string().min(1, "Password is required"),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `At least ${MIN_PASSWORD_LENGTH} characters`)
  .max(MAX_PASSWORD_LENGTH, `At most ${MAX_PASSWORD_LENGTH} characters`);

export const setPasswordSchema = z
  .object({
    setupCode: z.string().trim().min(1, "Setup code is required"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type SetPasswordFormValues = z.infer<typeof setPasswordSchema>;

export const bootstrapSchema = z
  .object({
    username: identifySchema.shape.username,
    email: z.string().trim().min(1, "Email is required").email("Invalid email"),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type BootstrapFormValues = z.infer<typeof bootstrapSchema>;
