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
import type { BackofficeApi } from "./backoffice-api";
import {
  apiRequest,
  expiresAtFromSeconds,
  unwrapData,
  unwrapList,
} from "./client";
import { clearAccessToken, setAccessToken } from "./token";

const BO = "/backoffice";

export function createRealAdapter(): BackofficeApi {
  return {
    async getHealth() {
      return unwrapData<HealthStatus>(
        await apiRequest("/health", { skipAuth: true })
      );
    },

    async bootstrapSuperAdmin(input: BootstrapSuperAdminInput) {
      return unwrapData<BootstrapSuperAdminResponse>(
        await apiRequest(`${BO}/bootstrap/super-admin`, {
          method: "POST",
          body: input,
          skipAuth: true,
        })
      );
    },

    async identify(input: IdentifyInput) {
      return unwrapData<IdentifyResponse>(
        await apiRequest(`${BO}/auth/identify`, {
          method: "POST",
          body: input,
          skipAuth: true,
        })
      );
    },

    async login(input: LoginInput) {
      const session = unwrapData<AuthSession>(
        await apiRequest(`${BO}/auth/login`, {
          method: "POST",
          body: input,
          skipAuth: true,
        })
      );
      setAccessToken(
        session.accessToken,
        expiresAtFromSeconds(session.expiresIn),
        session.userId
      );
      return session;
    },

    async setPassword(input: SetPasswordInput) {
      await apiRequest(`${BO}/auth/set-password`, {
        method: "POST",
        body: input,
        skipAuth: true,
      });
    },

    async logout() {
      clearAccessToken();
    },

    async getPermissionOptions() {
      return unwrapList<PermissionOption>(
        await apiRequest(`${BO}/roles/permissions?type=BACKOFFICE`)
      );
    },

    async getRoles() {
      return unwrapList<Role>(await apiRequest(`${BO}/roles`));
    },

    async createRole(input: CreateRoleInput) {
      return unwrapData<Role>(
        await apiRequest(`${BO}/roles`, { method: "POST", body: input })
      );
    },

    async assignRoleToUser(roleId: string, userId: string) {
      await apiRequest(`${BO}/roles/${roleId}/users/${userId}`, {
        method: "POST",
        body: {},
      });
    },

    async getPlanRolePermissionOptions() {
      return unwrapList<PermissionOption>(
        await apiRequest(`${BO}/plan-roles/permissions`)
      );
    },

    async getPlanRoles() {
      return unwrapList<PlanRole>(await apiRequest(`${BO}/plan-roles`));
    },

    async createPlanRole(input: CreatePlanRoleInput) {
      return unwrapData<PlanRole>(
        await apiRequest(`${BO}/plan-roles`, { method: "POST", body: input })
      );
    },

    async updatePlanRolePermissions(
      planRoleId: string,
      input: UpdatePermissionsInput
    ) {
      return unwrapData<PlanRole>(
        await apiRequest(`${BO}/plan-roles/${planRoleId}/permissions`, {
          method: "PATCH",
          body: input,
        })
      );
    },

    async getAvailablePlans() {
      return unwrapList<Plan>(
        await apiRequest("/plans/available", { skipAuth: true })
      );
    },

    async getPlans() {
      return unwrapList<Plan>(await apiRequest(`${BO}/plans`));
    },

    async createPlan(input: CreatePlanInput) {
      return unwrapData<Plan>(
        await apiRequest(`${BO}/plans`, { method: "POST", body: input })
      );
    },

    async setPlanStatus(planId: string, active: boolean) {
      return unwrapData<Plan>(
        await apiRequest(`${BO}/plans/${planId}/status`, {
          method: "PATCH",
          body: { active },
        })
      );
    },

    async getDiscounts() {
      return unwrapList<Discount>(await apiRequest(`${BO}/discounts`));
    },

    async createDiscount(input: CreateDiscountInput) {
      return unwrapData<Discount>(
        await apiRequest(`${BO}/discounts`, { method: "POST", body: input })
      );
    },

    async attachPlanDiscount(planId: string, input: AttachDiscountInput) {
      await apiRequest(`${BO}/discounts/plans/${planId}`, {
        method: "PATCH",
        body: input,
      });
    },

    async getUsers() {
      return unwrapList<BackofficeUser>(await apiRequest(`${BO}/users`));
    },

    async createUser(input: CreateBackofficeUserInput) {
      return unwrapData<BackofficeUser>(
        await apiRequest(`${BO}/users`, { method: "POST", body: input })
      );
    },

    async issueSetupCode(userId: string) {
      return unwrapData<SetupCodeResponse>(
        await apiRequest(`${BO}/users/${userId}/setup-code`, {
          method: "POST",
          body: {},
        })
      );
    },

    async getPendingSubscriptionPayments() {
      return unwrapList<PendingSubscriptionPayment>(
        await apiRequest(`${BO}/subscription-payments/pending`)
      );
    },

    async getSubscriptionReceipt(receiptId: string) {
      return apiRequest<Response>(
        `${BO}/subscription-payments/receipts/${receiptId}`,
        { raw: true }
      );
    },

    async approveSubscription(submissionId: string, input: ReviewNoteInput) {
      return unwrapData<ApproveSubscriptionResponse>(
        await apiRequest(
          `${BO}/subscription-payments/${submissionId}/approve`,
          { method: "POST", body: input }
        )
      );
    },

    async rejectSubscription(submissionId: string, input: ReviewNoteInput) {
      return unwrapData<RejectSubscriptionResponse>(
        await apiRequest(
          `${BO}/subscription-payments/${submissionId}/reject`,
          { method: "POST", body: input }
        )
      );
    },

    async getOrganisations() {
      return unwrapList<OrganisationSummary>(
        await apiRequest(`${BO}/organisations`)
      );
    },

    async createOrganisation(input: CreateOrganisationInput) {
      return unwrapData<CreateOrganisationResponse>(
        await apiRequest(`${BO}/organisations`, {
          method: "POST",
          body: input,
        })
      );
    },

    async changeOrganisationSubscription(
      organisationId: string,
      input: ChangeSubscriptionInput
    ) {
      return unwrapData<ChangeSubscriptionResponse>(
        await apiRequest(
          `${BO}/organisations/${organisationId}/subscription/change`,
          { method: "POST", body: input }
        )
      );
    },

    async getEntitlementEvent(eventId: string) {
      return unwrapData<EntitlementEvent>(
        await apiRequest(`${BO}/entitlement-events/${eventId}`)
      );
    },
  };
}
