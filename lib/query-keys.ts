export const queryKeys = {
  health: ["health"] as const,
  plans: ["plans"] as const,
  organisations: ["organisations"] as const,
  roles: ["roles"] as const,
  permissionOptions: ["roles", "permissions"] as const,
  planRoles: ["plan-roles"] as const,
  planRolePermissionOptions: ["plan-roles", "permissions"] as const,
  users: ["users"] as const,
  discounts: ["discounts"] as const,
  pendingSubscriptions: ["subscription-payments", "pending"] as const,
};
