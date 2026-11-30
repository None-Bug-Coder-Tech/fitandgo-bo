const STORAGE_KEY = "fitandgo.bo.session";

type StoredSession = {
  accessToken: string;
  expiresAt: string;
  userId: string;
  username?: string;
};

let memoryToken: string | null = null;
let memoryExpiry: string | null = null;
let memoryUserId: string | null = null;
let memoryUsername: string | null = null;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof sessionStorage !== "undefined";
}

function readStored(): StoredSession | null {
  if (!canUseStorage()) return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (
      !parsed?.accessToken ||
      !parsed?.expiresAt ||
      !parsed?.userId ||
      typeof parsed.accessToken !== "string"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStored(session: StoredSession): void {
  if (!canUseStorage()) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Private mode / quota — memory still works for this tab life.
  }
}

function removeStored(): void {
  if (!canUseStorage()) return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function isExpired(expiresAt: string): boolean {
  const t = Date.parse(expiresAt);
  return Number.isNaN(t) || t <= Date.now();
}

function persist(): void {
  if (!memoryToken || !memoryExpiry || !memoryUserId) return;
  writeStored({
    accessToken: memoryToken,
    expiresAt: memoryExpiry,
    userId: memoryUserId,
    ...(memoryUsername ? { username: memoryUsername } : {}),
  });
}

/** Restore token from sessionStorage after a full page reload. */
export function hydrateAccessToken(): string | null {
  const stored = readStored();
  if (!stored || isExpired(stored.expiresAt)) {
    removeStored();
    memoryToken = null;
    memoryExpiry = null;
    memoryUserId = null;
    memoryUsername = null;
    return null;
  }
  memoryToken = stored.accessToken;
  memoryExpiry = stored.expiresAt;
  memoryUserId = stored.userId;
  memoryUsername = stored.username?.trim() || null;
  return memoryToken;
}

export function getAccessToken(): string | null {
  if (!memoryToken) return null;
  if (memoryExpiry && isExpired(memoryExpiry)) {
    clearAccessToken();
    return null;
  }
  return memoryToken;
}

export function getSessionUserId(): string | null {
  if (!getAccessToken()) return null;
  return memoryUserId;
}

export function getSessionUsername(): string | null {
  if (!getAccessToken()) return null;
  return memoryUsername;
}

export function setAccessToken(
  token: string,
  expiresAt: string,
  userId?: string,
  username?: string
): void {
  memoryToken = token;
  memoryExpiry = expiresAt;
  if (userId) memoryUserId = userId;
  if (username) memoryUsername = username.trim();
  persist();
}

export function setSessionUser(
  userId: string,
  username?: string
): void {
  memoryUserId = userId;
  if (username) memoryUsername = username.trim();
  persist();
}

/** @deprecated Prefer setSessionUser */
export function setSessionUserId(userId: string): void {
  setSessionUser(userId);
}

export function clearAccessToken(): void {
  memoryToken = null;
  memoryExpiry = null;
  memoryUserId = null;
  memoryUsername = null;
  removeStored();
}

export function getTokenExpiresAt(): string | null {
  return memoryExpiry;
}
