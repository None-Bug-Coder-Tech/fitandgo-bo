"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { TextInput } from "@/components/ui/FormField";
import {
  bootstrapSuperAdmin,
  identify,
  setPassword,
  getErrorMessage,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  bootstrapSchema,
  setPasswordSchema,
  signInSchema,
  type BootstrapFormValues,
  type SetPasswordFormValues,
  type SignInFormValues,
} from "@/lib/schemas/auth";

type Step = "signIn" | "setPassword" | "bootstrap";

const STEP_COPY: Record<Step, { title: string; subtitle: string }> = {
  signIn: {
    title: "Sign in",
    subtitle: "Enter your FitAndGo backoffice username and password.",
  },
  setPassword: {
    title: "Set password",
    subtitle: "Enter the setup code shared with you, then choose a new password.",
  },
  bootstrap: {
    title: "First-time setup",
    subtitle: "Create the first administrator account for this environment.",
  },
};

export default function LoginPage() {
  const router = useRouter();
  const { login, authenticated, ready } = useAuth();

  const [step, setStep] = useState<Step>("signIn");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const signInForm = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { username: "", password: "" },
  });

  const setPasswordForm = useForm<SetPasswordFormValues>({
    resolver: zodResolver(setPasswordSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { setupCode: "", password: "", confirmPassword: "" },
  });

  const bootstrapForm = useForm<BootstrapFormValues>({
    resolver: zodResolver(bootstrapSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (ready && authenticated) {
      router.replace("/dashboard");
    }
  }, [ready, authenticated, router]);

  const copy = STEP_COPY[step];

  return (
    <div className="auth-shell">
      <div className="auth-atmosphere" aria-hidden="true" />

      <div className="auth-layout">
        <aside className="auth-brand-panel">
          <div className="auth-brand-inner">
            <p className="auth-eyebrow">Backoffice admin</p>
            <h1 className="auth-brand-hero font-brand">FitAndGo</h1>
            <p className="auth-brand-tagline">
              Manage gyms, plans, roles, and subscriptions in one place.
            </p>
            <ul className="auth-brand-points">
              <li>Organisations</li>
              <li>Plans &amp; discounts</li>
              <li>Subscription review</li>
            </ul>
          </div>
        </aside>

        <main className="auth-form-panel">
          <div className="auth-card" key={step}>
            <div className="auth-card-head">
              <p className="auth-card-brand font-brand">FitAndGo</p>
              <h2 className="auth-card-title">{copy.title}</h2>
              <p className="auth-card-sub">{copy.subtitle}</p>
            </div>

            {error ? (
              <Alert variant="error" live="assertive">
                {error}
              </Alert>
            ) : null}
            {info ? <Alert variant="success">{info}</Alert> : null}

            {step === "signIn" ? (
              <form
                className="auth-form"
                noValidate
                onSubmit={signInForm.handleSubmit(async (values) => {
                  setError(null);
                  setInfo(null);
                  setBusy(true);
                  try {
                    const res = await identify({
                      username: values.username.trim(),
                    });
                    if (res.nextStep === "SET_PASSWORD") {
                      setUsername(values.username.trim());
                      setStep("setPassword");
                      setInfo(
                        "This account needs a password. Enter the setup code shared with you."
                      );
                      return;
                    }
                    await login({
                      username: values.username.trim(),
                      password: values.password,
                    });
                    router.replace("/dashboard");
                  } catch (err) {
                    setError(getErrorMessage(err));
                  } finally {
                    setBusy(false);
                  }
                })}
              >
                <Controller
                  name="username"
                  control={signInForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="login-username"
                      label="Username"
                      required
                      autoFocus
                      autoComplete="username"
                      error={fieldState.error?.message}
                      hint="3–120 chars: letters, digits, . _ -"
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <Controller
                  name="password"
                  control={signInForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="login-password"
                      label="Password"
                      type="password"
                      required
                      autoComplete="current-password"
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <button
                  className="btn btn-primary auth-submit"
                  disabled={busy || signInForm.formState.isSubmitting}
                >
                  {busy ? "Signing in…" : "Sign in"}
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setStep("bootstrap");
                    setError(null);
                    setInfo(null);
                  }}
                >
                  First-time setup
                </button>
              </form>
            ) : null}

            {step === "setPassword" ? (
              <form
                className="auth-form"
                noValidate
                onSubmit={setPasswordForm.handleSubmit(async (values) => {
                  setError(null);
                  setBusy(true);
                  try {
                    await setPassword({
                      username,
                      setupCode: values.setupCode,
                      password: values.password,
                    });
                    setPasswordForm.reset();
                    signInForm.reset({ username, password: "" });
                    setInfo("Password set. Sign in with your new password.");
                    setStep("signIn");
                  } catch (err) {
                    setError(getErrorMessage(err));
                  } finally {
                    setBusy(false);
                  }
                })}
              >
                <p className="auth-user">
                  Set password for <strong>{username}</strong>
                </p>
                <Controller
                  name="setupCode"
                  control={setPasswordForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="setup-code"
                      label="Setup code"
                      required
                      autoFocus
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <Controller
                  name="password"
                  control={setPasswordForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="set-password"
                      label="New password"
                      type="password"
                      required
                      autoComplete="new-password"
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <Controller
                  name="confirmPassword"
                  control={setPasswordForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="confirm-password"
                      label="Confirm password"
                      type="password"
                      required
                      autoComplete="new-password"
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <button className="btn btn-primary auth-submit" disabled={busy}>
                  {busy ? "Saving…" : "Set password"}
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setStep("signIn");
                    setPasswordForm.reset();
                    setError(null);
                    setInfo(null);
                  }}
                >
                  Back to sign-in
                </button>
              </form>
            ) : null}

            {step === "bootstrap" ? (
              <form
                className="auth-form"
                noValidate
                onSubmit={bootstrapForm.handleSubmit(async (values) => {
                  setError(null);
                  setInfo(null);
                  setBusy(true);
                  try {
                    const res = await bootstrapSuperAdmin({
                      username: values.username,
                      email: values.email,
                      password: values.password,
                    });
                    setUsername(values.username);
                    signInForm.reset({
                      username: values.username,
                      password: "",
                    });
                    setInfo(
                      `Administrator “${res.username}” created. Sign in with your password.`
                    );
                    bootstrapForm.reset();
                    setStep("signIn");
                  } catch (err) {
                    setError(getErrorMessage(err));
                  } finally {
                    setBusy(false);
                  }
                })}
              >
                <Controller
                  name="username"
                  control={bootstrapForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="boot-username"
                      label="Username"
                      required
                      autoFocus
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <Controller
                  name="email"
                  control={bootstrapForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="boot-email"
                      label="Email"
                      type="email"
                      required
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <Controller
                  name="password"
                  control={bootstrapForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="boot-password"
                      label="Password"
                      type="password"
                      required
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <Controller
                  name="confirmPassword"
                  control={bootstrapForm.control}
                  render={({ field, fieldState }) => (
                    <TextInput
                      id="boot-confirm"
                      label="Confirm password"
                      type="password"
                      required
                      error={fieldState.error?.message}
                      disabled={busy}
                      {...field}
                    />
                  )}
                />
                <button className="btn btn-primary auth-submit" disabled={busy}>
                  {busy ? "Creating…" : "Create administrator"}
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setStep("signIn");
                    bootstrapForm.reset();
                    setError(null);
                  }}
                >
                  Back to sign-in
                </button>
              </form>
            ) : null}

            <p className="auth-meta">FitAndGo Backoffice</p>
          </div>
        </main>
      </div>
    </div>
  );
}
