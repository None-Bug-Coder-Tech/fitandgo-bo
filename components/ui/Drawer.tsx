"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type DrawerSize = "sm" | "md" | "lg";

const WIDTH: Record<DrawerSize, string> = {
  sm: "400px",
  md: "520px",
  lg: "720px",
};

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  dirty = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: DrawerSize;
  /** When true, backdrop/Escape ask before closing. */
  dirty?: boolean;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  function requestClose() {
    if (dirtyRef.current) {
      const ok = window.confirm(
        "You have unsaved changes. Close and discard them?"
      );
      if (!ok) return;
    }
    onCloseRef.current();
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="drawer-root" role="presentation">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close panel"
        onClick={requestClose}
      />
      <div
        ref={panelRef}
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{ width: `min(100vw, ${WIDTH[size]})` }}
      >
        <header className="drawer-header">
          <div>
            <h2 id={titleId} className="drawer-title">
              {title}
            </h2>
            {description ? (
              <p className="drawer-desc">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close"
            onClick={requestClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div className="drawer-body">{children}</div>
        {footer ? <footer className="drawer-footer">{footer}</footer> : null}
      </div>
    </div>
  );
}
