import type {
  ApproveSubscriptionResponse,
  AttachDiscountInput,
  AuthSession,
  BackofficeUser,
  BootstrapSuperAdminInput,
  BootstrapSuperAdminResponse,
  ChangeSubscriptionInput,
  ChangeSubscriptionResponse,
  CreateBackofficeUserInput,
  CreateOrganisationInput,
  CreateOrganisationResponse,
  OrganisationSummary,
  CreateDiscountInput,
  CreatePlanInput,
  CreatePlanRoleInput,
  CreateRoleInput,
  Discount,
  EntitlementEvent,
  HealthStatus,
  IdentifyInput,
  IdentifyResponse,
  LoginInput,
  PendingSubscriptionPayment,
  PermissionOption,
  Plan,
  PlanRole,
  RejectSubscriptionResponse,
  ReviewNoteInput,
  Role,
  SetPasswordInput,
  SetupCodeResponse,
  UpdatePermissionsInput,
} from "../types";

export interface BackofficeApi {
  getHealth(): Promise<HealthStatus>;
  bootstrapSuperAdmin(
    input: BootstrapSuperAdminInput
  ): Promise<BootstrapSuperAdminResponse>;

  identify(input: IdentifyInput): Promise<IdentifyResponse>;
  login(input: LoginInput): Promise<AuthSession>;
  setPassword(input: SetPasswordInput): Promise<void>;
  logout(): Promise<void>;

  getPermissionOptions(): Promise<PermissionOption[]>;
  getRoles(): Promise<Role[]>;
  createRole(input: CreateRoleInput): Promise<Role>;
  assignRoleToUser(roleId: string, userId: string): Promise<void>;

  getPlanRolePermissionOptions(): Promise<PermissionOption[]>;
  getPlanRoles(): Promise<PlanRole[]>;
  createPlanRole(input: CreatePlanRoleInput): Promise<PlanRole>;
  updatePlanRolePermissions(
    planRoleId: string,
    input: UpdatePermissionsInput
  ): Promise<PlanRole>;

  getAvailablePlans(): Promise<Plan[]>;
  getPlans(): Promise<Plan[]>;
  createPlan(input: CreatePlanInput): Promise<Plan>;
  setPlanStatus(planId: string, active: boolean): Promise<Plan>;

  getDiscounts(): Promise<Discount[]>;
  createDiscount(input: CreateDiscountInput): Promise<Discount>;
  attachPlanDiscount(
    planId: string,
    input: AttachDiscountInput
  ): Promise<void>;

  getUsers(): Promise<BackofficeUser[]>;
  createUser(input: CreateBackofficeUserInput): Promise<BackofficeUser>;
  issueSetupCode(userId: string): Promise<SetupCodeResponse>;

  getPendingSubscriptionPayments(): Promise<PendingSubscriptionPayment[]>;
  getSubscriptionReceipt(receiptId: string): Promise<Response>;
  approveSubscription(
    submissionId: string,
    input: ReviewNoteInput
  ): Promise<ApproveSubscriptionResponse>;
  rejectSubscription(
    submissionId: string,
    input: ReviewNoteInput
  ): Promise<RejectSubscriptionResponse>;

  getOrganisations(): Promise<OrganisationSummary[]>;
  createOrganisation(
    input: CreateOrganisationInput
  ): Promise<CreateOrganisationResponse>;

  changeOrganisationSubscription(
    organisationId: string,
    input: ChangeSubscriptionInput
  ): Promise<ChangeSubscriptionResponse>;
  getEntitlementEvent(eventId: string): Promise<EntitlementEvent>;
}
