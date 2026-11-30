"use client";

import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";

/** Blocking page loader — keep layout, announce politely. */
export function QueryLoading({ message }: { message: string }) {
  return (
    <div
      className="loading-overlay"
      style={{ padding: 40 }}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export function QueryError({
  error,
  onRetry,
  title = "Failed to load",
}: {
  error: unknown;
  onRetry: () => void;
  title?: string;
}) {
  return <ErrorState title={title} error={error} onRetry={onRetry} />;
}

export function QueryEmpty({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return <EmptyState title={title} description={hint} action={action} />;
}

/** Table skeleton — headers stay conceptual; rows pulse (Pirai loader skill). */
export function TableSkeleton({
  rows = 6,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  return (
    <div
      className="table-container table-skeleton"
      aria-hidden="true"
      aria-busy="true"
    >
      <div className="table-skeleton-header">
        {Array.from({ length: columns }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 12, flex: 1 }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="table-skeleton-row">
          {Array.from({ length: columns }).map((_, j) => (
            <div
              key={j}
              className="skeleton"
              style={{ height: 16, flex: 1 }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
