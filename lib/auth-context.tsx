"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  clearAccessToken,
  getAccessToken,
  getSessionUserId,
  getSessionUsername,
  hydrateAccessToken,
  login as apiLogin,
  logout as apiLogout,
  setSessionUser,
  setUnauthorizedHandler,
} from "./api";
import type { AuthSession, LoginInput } from "./types";

interface AuthState {
  ready: boolean;
  authenticated: boolean;
  userId: string | null;
  username: string | null;
  login: (input: LoginInput) => Promise<AuthSession>;
  logout: () => void;
  setSessionUser: (userId: string, username?: string) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);

  const clearSession = useCallback(() => {
    clearAccessToken();
    setUserId(null);
    setUsername(null);
  }, []);

  useEffect(() => {
    // Restore session across refresh (sessionStorage). Cleared on tab close / logout / 401.
    hydrateAccessToken();
    setUserId(getSessionUserId());
    setUsername(getSessionUsername());
    setReady(true);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      router.replace("/login");
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, router]);

  const applySessionUser = useCallback((id: string, name?: string) => {
    setSessionUser(id, name);
    setUserId(id);
    if (name) setUsername(name);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const session = await apiLogin(input);
      applySessionUser(session.userId, input.username.trim());
      return session;
    },
    [applySessionUser]
  );

  const logout = useCallback(() => {
    apiLogout();
    clearSession();
    router.replace("/login");
  }, [clearSession, router]);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      authenticated: ready && !!userId && !!getAccessToken(),
      userId,
      username,
      login,
      logout,
      setSessionUser: applySessionUser,
    }),
    [ready, userId, username, login, logout, applySessionUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
