"use client";

import { getErrorMessage } from "@/lib/api";

/** Pirai empty-error-states: API/network failure with retry. */
export function ErrorState({
  title = "Something went wrong",
  error,
  message,
  onRetry,
}: {
  title?: string;
  error?: unknown;
  message?: string;
  onRetry?: () => void;
}) {
  const detail = message ?? (error !== undefined ? getErrorMessage(error) : null);

  return (
    <div className="empty-state" role="alert">
      <p className="empty-state-title">{title}</p>
      {detail ? (
        <div className="alert alert-error" style={{ maxWidth: 520 }}>
          {detail}
        </div>
      ) : null}
      {onRetry ? (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}
