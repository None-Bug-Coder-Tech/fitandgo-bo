"use client";

import { useAuth } from "@/lib/auth-context";

export default function AppHeader() {
  const { username, userId, logout } = useAuth();
  const displayName = username || (userId ? `User ${userId.slice(0, 8)}` : null);
  const initials = displayName
    ? displayName
        .split(/[\s._-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("") || "FG"
    : "FG";

  return (
    <header className="tenant-header">
      <div className="tenant-header-left">
        <div className="tenant-avatar" aria-hidden="true">
          {initials}
        </div>
        <div className="tenant-details">
          <div className="tenant-title-row">
            <span className="tenant-name">FitAndGo Backoffice</span>
          </div>
          {displayName ? (
            <div className="tenant-status-row">
              <span className="tenant-tz" title={displayName}>
                Signed in as {displayName}
              </span>
            </div>
          ) : null}
        </div>
      </div>
      <div className="tenant-header-right">
        <button type="button" className="btn-switch-tenant" onClick={logout}>
          Sign out
        </button>
      </div>
    </header>
  );
}
