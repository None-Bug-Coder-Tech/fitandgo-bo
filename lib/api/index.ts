import type { BackofficeApi } from "./backoffice-api";
import { createRealAdapter } from "./real-adapter";

export { ApiError, getErrorMessage } from "./errors";
export type { BackofficeApi } from "./backoffice-api";
export {
  clearAccessToken,
  getAccessToken,
  getSessionUserId,
  getSessionUsername,
  getTokenExpiresAt,
  hydrateAccessToken,
  setAccessToken,
  setSessionUser,
  setSessionUserId,
} from "./token";
export { setUnauthorizedHandler } from "./client";

let instance: BackofficeApi | null = null;

export function getBackofficeApi(): BackofficeApi {
  if (!instance) {
    instance = createRealAdapter();
  }
  return instance;
}

export function resetBackofficeApi(): void {
  instance = null;
}

const api = getBackofficeApi();

export const getHealth = () => api.getHealth();
export const bootstrapSuperAdmin = (
  ...args: Parameters<BackofficeApi["bootstrapSuperAdmin"]>
) => api.bootstrapSuperAdmin(...args);

export const identify = (...args: Parameters<BackofficeApi["identify"]>) =>
  api.identify(...args);
export const login = (...args: Parameters<BackofficeApi["login"]>) =>
  api.login(...args);
export const setPassword = (...args: Parameters<BackofficeApi["setPassword"]>) =>
  api.setPassword(...args);
export const logout = () => api.logout();

export const getPermissionOptions = () => api.getPermissionOptions();
export const getRoles = () => api.getRoles();
export const createRole = (...args: Parameters<BackofficeApi["createRole"]>) =>
  api.createRole(...args);
export const assignRoleToUser = (
  ...args: Parameters<BackofficeApi["assignRoleToUser"]>
) => api.assignRoleToUser(...args);

export const getPlanRolePermissionOptions = () =>
  api.getPlanRolePermissionOptions();
export const getPlanRoles = () => api.getPlanRoles();
export const createPlanRole = (
  ...args: Parameters<BackofficeApi["createPlanRole"]>
) => api.createPlanRole(...args);
export const updatePlanRolePermissions = (
  ...args: Parameters<BackofficeApi["updatePlanRolePermissions"]>
) => api.updatePlanRolePermissions(...args);

export const getAvailablePlans = () => api.getAvailablePlans();
export const getPlans = () => api.getPlans();
export const createPlan = (...args: Parameters<BackofficeApi["createPlan"]>) =>
  api.createPlan(...args);
export const setPlanStatus = (
  ...args: Parameters<BackofficeApi["setPlanStatus"]>
) => api.setPlanStatus(...args);

export const getDiscounts = () => api.getDiscounts();
export const createDiscount = (
  ...args: Parameters<BackofficeApi["createDiscount"]>
) => api.createDiscount(...args);
export const attachPlanDiscount = (
  ...args: Parameters<BackofficeApi["attachPlanDiscount"]>
) => api.attachPlanDiscount(...args);

export const getUsers = () => api.getUsers();
export const createUser = (...args: Parameters<BackofficeApi["createUser"]>) =>
  api.createUser(...args);
export const issueSetupCode = (
  ...args: Parameters<BackofficeApi["issueSetupCode"]>
) => api.issueSetupCode(...args);

export const getPendingSubscriptionPayments = () =>
  api.getPendingSubscriptionPayments();
export const getSubscriptionReceipt = (
  ...args: Parameters<BackofficeApi["getSubscriptionReceipt"]>
) => api.getSubscriptionReceipt(...args);
export const approveSubscription = (
  ...args: Parameters<BackofficeApi["approveSubscription"]>
) => api.approveSubscription(...args);
export const rejectSubscription = (
  ...args: Parameters<BackofficeApi["rejectSubscription"]>
) => api.rejectSubscription(...args);
export const getOrganisations = () => api.getOrganisations();
export const createOrganisation = (
  ...args: Parameters<BackofficeApi["createOrganisation"]>
) => api.createOrganisation(...args);
export const changeOrganisationSubscription = (
  ...args: Parameters<BackofficeApi["changeOrganisationSubscription"]>
) => api.changeOrganisationSubscription(...args);
export const getEntitlementEvent = (
  ...args: Parameters<BackofficeApi["getEntitlementEvent"]>
) => api.getEntitlementEvent(...args);
