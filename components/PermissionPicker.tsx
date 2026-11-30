"use client";

import type { PermissionOption } from "@/lib/types";

interface Props {
  options: PermissionOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}

export default function PermissionPicker({
  options,
  selectedIds,
  onChange,
  disabled,
}: Props) {
  const selected = new Set(selectedIds);

  function toggle(opt: PermissionOption) {
    const locked = opt.mandatory || opt.editable === false;
    if (disabled || locked) return;
    const next = new Set(selected);
    if (next.has(opt.id)) next.delete(opt.id);
    else next.add(opt.id);
    for (const o of options) {
      if (o.mandatory) next.add(o.id);
    }
    onChange([...next]);
  }

  if (!options.length) {
    return (
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        No permission options loaded.
      </p>
    );
  }

  return (
    <div className="permission-grid">
      {options.map((opt) => {
        const locked = opt.mandatory || opt.editable === false;
        const checked = selected.has(opt.id) || opt.mandatory;
        return (
          <label
            key={opt.id}
            className={`permission-item ${opt.mandatory ? "mandatory" : ""}`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled || locked}
              onChange={() => toggle(opt)}
            />
            <span>
              <strong>{opt.name}</strong>
              <small>{opt.code}</small>
              {opt.mandatory ? <em>Required</em> : null}
              {opt.editable === false && !opt.mandatory ? (
                <em>Locked</em>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

/** Seed selection with all mandatory permission IDs. */
export function withMandatorySelected(
  options: PermissionOption[],
  current: string[] = []
): string[] {
  const set = new Set(current);
  for (const o of options) {
    if (o.mandatory) set.add(o.id);
  }
  return [...set];
}
