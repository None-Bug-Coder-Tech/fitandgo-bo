// ── Auth ────────────────────────────────────────────────────────────────────

export type AuthNextStep = "ENTER_PASSWORD" | "SET_PASSWORD";

export interface IdentifyResponse {
  nextStep: AuthNextStep;
}

export interface IdentifyInput {
  username: string;
}

export interface LoginInput {
  username: string;
  password: string;
}

export interface SetPasswordInput {
  username: string;
  setupCode: string;
  password: string;
}

export interface AuthSession {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
}

export interface SetupCodeResponse {
  setupCode: string;
  expiresAt: string;
}

export interface BootstrapSuperAdminInput {
  username: string;
  email: string;
  password: string;
}

export interface BootstrapSuperAdminResponse {
  id: string;
  username: string;
  email: string;
  passwordStatus: string;
  roleName: string;
  roleId: string;
  permissionCodes: string[];
}

// ── Permissions & roles ─────────────────────────────────────────────────────

export type BackofficeRoleType = "BACKOFFICE" | "EXTERNAL";

export interface PermissionOption {
  id: string;
  code: string;
  name: string;
  mandatory: boolean;
  editable?: boolean;
  allowed?: boolean;
}

export interface Role {
  id: string;
  name: string;
  type: BackofficeRoleType;
  description?: string;
  permissionIds?: string[];
  permissions?: PermissionOption[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoleInput {
  name: string;
  type: BackofficeRoleType;
  permissionIds: string[];
  description?: string;
}

export interface PlanRole {
  id: string;
  name: string;
  description?: string;
  active?: boolean;
  permissionIds?: string[];
  permissions?: PermissionOption[];
  createdAt?: string;
  updatedAt?: string;
  syncing?: boolean;
}

export interface CreatePlanRoleInput {
  name: string;
  description?: string;
  permissionIds: string[];
}

export interface UpdatePermissionsInput {
  permissionIds: string[];
}

// ── Plans & discounts ───────────────────────────────────────────────────────

export interface PlanPrice {
  id?: string;
  durationInMonths: number;
  price: number;
  currency: string;
  active: boolean;
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  description?: string;
  planRoleId: string;
  pricing: PlanPrice[];
  price?: number;
  currency?: string;
  trialDays: number;
  billingInterval?: string;
  paymentRequired: boolean;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePlanInput {
  code: string;
  name: string;
  description?: string;
  planRoleId: string;
  pricing: Omit<PlanPrice, "id">[];
  trialDays: number;
  paymentRequired: boolean;
  active: boolean;
}

export interface Discount {
  id: string;
  name: string;
  percentage: number;
  createdAt?: string;
}

export interface CreateDiscountInput {
  name: string;
  percentage: number;
}

export interface AttachDiscountInput {
  discountId: string;
}

export interface ChangeSubscriptionInput {
  planId: string;
  planPriceId: string;
}

export interface ChangeSubscriptionResponse {
  organisationId: string;
  subscriptionId: string;
  planId: string;
  planPriceId: string;
  entitlementEventId: string;
  status: "ENTITLEMENT_UPDATE_PENDING" | string;
}

export type EntitlementEventStatus = "PENDING" | "COMPLETED" | "FAILED" | string;

export interface EntitlementEvent {
  id: string;
  organisationId: string;
  eventType: string;
  status: EntitlementEventStatus;
  attempts: number;
}

export interface HealthStatus {
  application?: string;
  status: string;
}

// ── Organisations (backoffice provisioning) ─────────────────────────────────

export type ProvisioningStatus = "PENDING_SYNC" | string;

export interface OrganisationSummary {
  id: string;
  name: string;
  code: string;
  subdomain: string;
  email: string;
  address?: string;
  createdAt?: string;
  subscriptionStatus?: string;
}

export interface CreateOrganisationInput {
  name: string;
  domainName: string;
  username?: string;
  email: string;
  password: string;
  address: string;
  planId: string;
  planPriceId: string;
}

export interface CreateOrganisationResponse {
  organisationId: string;
  ownerUserId: string;
  subscriptionId: string;
  organisationCode: string;
  subdomain: string;
  organisationUrl: string;
  provisioningStatus: ProvisioningStatus;
}

export const RESERVED_DOMAIN_NAMES = ["admin", "www"] as const;

// ── Users ───────────────────────────────────────────────────────────────────

export interface BackofficeUser {
  id: string;
  username: string;
  email: string;
  roleIds?: string[];
  roles?: Role[];
  passwordStatus?: "NOT_SET" | "SET" | string;
  status?: string;
  active?: boolean;
  createdAt?: string;
}

export interface CreateBackofficeUserInput {
  username: string;
  email: string;
  roleIds: string[];
}

// ── Subscription review ─────────────────────────────────────────────────────

export type SubscriptionSubmissionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export interface PendingSubscriptionPayment {
  id: string;
  organisationId: string;
  organisationName: string;
  subscriptionId: string;
  planName: string;
  amount: number;
  method: string;
  reference: string;
  receiptId: string;
  submittedAt: string;
}

export interface ReviewNoteInput {
  note: string;
}

export interface ApproveSubscriptionResponse {
  submissionId: string;
  subscriptionId: string;
  status: "APPROVED";
}

export interface RejectSubscriptionResponse {
  submissionId: string;
  status: "REJECTED";
}
