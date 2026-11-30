"use client";

import type { ReactNode } from "react";

type AlertVariant = "error" | "success" | "warning" | "info";

const CLASS: Record<AlertVariant, string> = {
  error: "alert alert-error",
  success: "alert alert-success",
  warning: "alert alert-warning",
  info: "alert alert-info",
};

export function Alert({
  variant = "info",
  children,
  live = "polite",
}: {
  variant?: AlertVariant;
  children: ReactNode;
  live?: "polite" | "assertive" | "off";
}) {
  return (
    <div
      className={CLASS[variant]}
      role={variant === "error" ? "alert" : "status"}
      aria-live={live === "off" ? undefined : live}
    >
      {children}
    </div>
  );
}
