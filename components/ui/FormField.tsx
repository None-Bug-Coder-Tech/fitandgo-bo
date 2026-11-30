"use client";

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

type BaseProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
};

/** Pirai forms/accessibility: visible label, required marker, aria-invalid, error alert. */
export function FormField({
  id,
  label,
  required,
  error,
  hint,
  children,
}: BaseProps & { children: ReactNode }) {
  return (
    <div className={`field ${error ? "field-has-error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {required ? (
          <span className="field-required" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function TextInput({
  id,
  label,
  required,
  error,
  hint,
  optional,
  ...rest
}: BaseProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
    optional?: boolean;
  }) {
  const showOptional = optional && !required;
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className={`field ${error ? "field-has-error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {required ? (
          <span className="field-required" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
        {showOptional ? (
          <span className="field-optional"> (optional)</span>
        ) : null}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        aria-errormessage={error ? `${id}-error` : undefined}
        required={required}
        {...rest}
      />
      {hint && !error ? (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function TextSelect({
  id,
  label,
  required,
  error,
  hint,
  children,
  ...rest
}: BaseProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    children: ReactNode;
  }) {
  const describedBy = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className={`field ${error ? "field-has-error" : ""}`}>
      <label htmlFor={id}>
        {label}
        {required ? (
          <span className="field-required" aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        aria-errormessage={error ? `${id}-error` : undefined}
        required={required}
        {...rest}
      >
        {children}
      </select>
      {hint && !error ? (
        <span id={`${id}-hint`} className="field-hint">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
