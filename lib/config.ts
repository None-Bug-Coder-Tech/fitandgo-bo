/**
 * Browser-facing API prefix. Prefer same-origin `/bo-api` (Next rewrite → backoffice :8086).
 * Org API lives on :8085 and is NOT used by this backoffice portal.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "/bo-api";

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

/** DNS label for organisation subdomain (not a full URL). */
export const DOMAIN_NAME_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
