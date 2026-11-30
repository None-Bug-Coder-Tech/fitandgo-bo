"use client";

/** Pirai empty-error-states: 403 — not EmptyState. */
export function ForbiddenState({
  permission,
  message,
}: {
  permission?: string;
  message?: string;
}) {
  return (
    <div className="empty-state" role="status">
      <p className="empty-state-title">Access restricted</p>
      <p className="empty-state-desc">
        {message ??
          "You do not have permission for this action. Ask an administrator for access."}
      </p>
      {permission ? (
        <p className="empty-state-desc" style={{ opacity: 0.7 }}>
          Required permission: {permission.replace(/^BO_/, "").replace(/_/g, " ").toLowerCase()}
        </p>
      ) : null}
    </div>
  );
}
