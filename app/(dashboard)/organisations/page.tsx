"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { TableSkeleton } from "@/components/QueryState";
import { Alert } from "@/components/ui/Alert";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ForbiddenState } from "@/components/ui/ForbiddenState";
import { TextInput, TextSelect } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  ApiError,
  changeOrganisationSubscription,
  createOrganisation,
  getEntitlementEvent,
  getErrorMessage,
  getOrganisations,
  getPlans,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  changeSubscriptionSchema,
  createOrganisationSchema,
  type ChangeSubscriptionFormValues,
  type CreateOrganisationFormValues,
} from "@/lib/schemas/organisation";
import type {
  CreateOrganisationResponse,
  EntitlementEvent,
  OrganisationSummary,
  PlanPrice,
} from "@/lib/types";

function isForbidden(err: unknown): boolean {
  return err instanceof ApiError && err.status === 403;
}

function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function OrganisationsPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [changeOrg, setChangeOrg] = useState<OrganisationSummary | null>(null);
  const [created, setCreated] = useState<CreateOrganisationResponse | null>(
    null
  );
  const [createForbidden, setCreateForbidden] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [changeSuccess, setChangeSuccess] = useState<string | null>(null);
  const [event, setEvent] = useState<EntitlementEvent | null>(null);
  const [polling, setPolling] = useState(false);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const createSummaryRef = useRef<HTMLDivElement>(null);

  const plansQuery = useQuery({
    queryKey: queryKeys.plans,
    queryFn: getPlans,
  });

  const orgsQuery = useQuery({
    queryKey: queryKeys.organisations,
    queryFn: getOrganisations,
    retry: (count, err) => !isForbidden(err) && count < 1,
  });

  const listForbidden = isForbidden(orgsQuery.error);
  const orgs: OrganisationSummary[] = listForbidden
    ? []
    : orgsQuery.data ?? [];
  const activePlans = useMemo(
    () => (plansQuery.data ?? []).filter((p) => p.active),
    [plansQuery.data]
  );

  const createForm = useForm<CreateOrganisationFormValues>({
    resolver: zodResolver(createOrganisationSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      domainName: "",
      email: "",
      username: "",
      password: "",
      address: "",
      planId: "",
      planPriceId: "",
    },
  });

  const changeForm = useForm<ChangeSubscriptionFormValues>({
    resolver: zodResolver(changeSubscriptionSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      organisationId: "",
      planId: "",
      planPriceId: "",
    },
  });

  const createPlanId = createForm.watch("planId");
  const changePlanId = changeForm.watch("planId");
  const createPrices: PlanPrice[] =
    activePlans.find((p) => p.id === createPlanId)?.pricing || [];
  const changePrices: PlanPrice[] =
    activePlans.find((p) => p.id === changePlanId)?.pricing || [];

  const createMutation = useMutation({
    mutationFn: createOrganisation,
    onSuccess: async (res) => {
      setCreated(res);
      setCreateError(null);
      createForm.reset();
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.organisations });
    },
    onError: (err) => {
      if (isForbidden(err)) {
        setCreateForbidden(true);
        setCreateError(
          "You do not have permission to create organisations. Ask an administrator for access."
        );
      } else {
        setCreateError(getErrorMessage(err));
      }
    },
  });

  const changeMutation = useMutation({
    mutationFn: (values: ChangeSubscriptionFormValues) =>
      changeOrganisationSubscription(values.organisationId, {
        planId: values.planId,
        planPriceId: values.planPriceId,
      }),
    onSuccess: (res) => {
      setChangeSuccess("Plan change submitted. Waiting for confirmation…");
      setChangeError(null);
      void pollEvent(res.entitlementEventId);
    },
    onError: (err) => {
      setChangeError(getErrorMessage(err));
    },
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (pollTimer.current) clearTimeout(pollTimer.current);
    };
  }, []);

  useEffect(() => {
    if (created) createSummaryRef.current?.focus();
  }, [created]);

  function stopPolling() {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    pollTimer.current = null;
    setPolling(false);
  }

  async function pollEvent(eventId: string, attempt = 0) {
    if (!mounted.current) return;
    setPolling(true);
    try {
      const ev = await getEntitlementEvent(eventId);
      if (!mounted.current) return;
      setEvent(ev);
      if (ev.status === "COMPLETED") {
        setChangeSuccess("Plan change completed.");
        stopPolling();
        void queryClient.invalidateQueries({
          queryKey: queryKeys.organisations,
        });
        return;
      }
      if (ev.status === "FAILED") {
        setChangeError("Plan change failed. Please try again or contact support.");
        stopPolling();
        return;
      }
      const delay = Math.min(2000 * 2 ** attempt, 15000);
      pollTimer.current = setTimeout(() => {
        void pollEvent(eventId, attempt + 1);
      }, delay);
    } catch (err) {
      if (!mounted.current) return;
      setChangeError(getErrorMessage(err));
      stopPolling();
    }
  }

  function openCreate() {
    setCreateError(null);
    setCreateForbidden(false);
    createForm.reset();
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    createForm.reset();
    setCreateError(null);
  }

  function openChange(org: OrganisationSummary) {
    stopPolling();
    setEvent(null);
    setChangeError(null);
    setChangeSuccess(null);
    setChangeOrg(org);
    changeForm.reset({
      organisationId: org.id,
      planId: "",
      planPriceId: "",
    });
  }

  function closeChange() {
    if (polling || changeMutation.isPending) {
      const ok = window.confirm("A plan change is in progress. Close anyway?");
      if (!ok) return;
    }
    stopPolling();
    setChangeOrg(null);
    changeForm.reset();
    setChangeError(null);
    setChangeSuccess(null);
    setEvent(null);
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setCreateError("Could not copy. Select the value and copy manually.");
    }
  }

  const loading = plansQuery.isLoading || orgsQuery.isLoading;
  const loadError =
    plansQuery.error || (!listForbidden ? orgsQuery.error : null);

  if (loading) {
    return (
      <div className="org-page">
        <PageHeader
          title="Organisations"
          subtitle="Create and manage gym organisations."
        />
        <TableSkeleton rows={6} columns={6} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="org-page">
        <PageHeader title="Organisations" />
        <ErrorState
          title="Failed to load organisations"
          error={loadError}
          onRetry={() => {
            void plansQuery.refetch();
            void orgsQuery.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="org-page">
      <PageHeader
        title="Organisations"
        subtitle="Create and manage gym organisations."
        actions={
          !createForbidden ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={openCreate}
            >
              Create organisation
            </button>
          ) : undefined
        }
      />

      {created ? (
        <div
          ref={createSummaryRef}
          tabIndex={-1}
          className="alert alert-success setup-code-box"
          role="status"
          aria-live="polite"
        >
          <strong>Organisation created — share with the gym owner</strong>
          <span>
            Setup status: <strong>{created.provisioningStatus}</strong>. Share
            the code and URL below. Do not create the same gym again.
          </span>
          <div className="btn-row">
            <code className="setup-code">{created.organisationCode}</code>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void copyText(created.organisationCode)}
            >
              Copy code
            </button>
          </div>
          <div className="btn-row">
            <code className="setup-code" style={{ fontSize: "0.95rem" }}>
              {created.organisationUrl}
            </code>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void copyText(created.organisationUrl)}
            >
              Copy URL
            </button>
          </div>
          <small style={{ color: "var(--text-muted)" }}>
            Subdomain: {created.subdomain}
          </small>
        </div>
      ) : null}

      <section className="org-list-card" aria-labelledby="orgs-list-heading">
        <div className="org-list-toolbar">
          <h3 id="orgs-list-heading">Gyms</h3>
          <span className="badge badge-blue">
            {listForbidden ? "No access" : `${orgs.length} total`}
          </span>
        </div>

        {listForbidden ? (
          <div style={{ padding: 24 }}>
            <ForbiddenState permission="BO_ORGANISATION_VIEW" />
          </div>
        ) : !orgs.length ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No organisations yet"
              description="Create a gym organisation to get started."
              action={
                !createForbidden ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openCreate}
                  >
                    Create organisation
                  </button>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="table-container" style={{ border: "none", borderRadius: 0 }}>
            <table className="data-table org-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Code</th>
                  <th scope="col">Subdomain</th>
                  <th scope="col">Email</th>
                  <th scope="col">Subscription</th>
                  <th scope="col">Created</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orgs.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <div className="org-name">{o.name}</div>
                      <div className="org-meta" title={o.id}>
                        {o.id.slice(0, 8)}…
                      </div>
                    </td>
                    <td>
                      <code title={o.code}>{o.code}</code>
                    </td>
                    <td>{o.subdomain}</td>
                    <td>{o.email}</td>
                    <td>
                      <span className="badge badge-blue">
                        {o.subscriptionStatus || "—"}
                      </span>
                    </td>
                    <td className="org-date" title={o.createdAt}>
                      {formatShortDate(o.createdAt)}
                    </td>
                    <td>
                      <div className="org-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openChange(o)}
                        >
                          Change plan
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create drawer */}
      <Drawer
        open={createOpen}
        onClose={closeCreate}
        title="Create organisation"
        description="Enter gym details, owner login, and the starting subscription plan."
        size="md"
        dirty={createForm.formState.isDirty && !createMutation.isPending}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeCreate}
              disabled={createMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-org-form"
              className="btn btn-primary"
              disabled={createMutation.isPending || createForbidden}
            >
              {createMutation.isPending ? "Creating…" : "Create"}
            </button>
          </>
        }
      >
        {createForbidden ? (
          <ForbiddenState permission="BO_ORGANISATION_MANAGE" />
        ) : (
          <>
            {createError ? (
              <Alert variant="error" live="assertive">
                {createError}
              </Alert>
            ) : null}
            <form
              id="create-org-form"
              className="stack-form"
              noValidate
              aria-busy={createMutation.isPending}
              onSubmit={createForm.handleSubmit((values) => {
                setCreateError(null);
                setCreated(null);
                createMutation.mutate({
                  name: values.name,
                  domainName: values.domainName,
                  email: values.email,
                  password: values.password,
                  address: values.address,
                  planId: values.planId,
                  planPriceId: values.planPriceId,
                  ...(values.username?.trim()
                    ? { username: values.username.trim() }
                    : {}),
                });
              })}
            >
              <Controller
                name="name"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextInput
                    id="org-name"
                    label="Gym name"
                    required
                    error={fieldState.error?.message}
                    disabled={createMutation.isPending}
                    {...field}
                  />
                )}
              />
              <Controller
                name="domainName"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextInput
                    id="org-domain"
                    label="Domain (subdomain label)"
                    required
                    error={fieldState.error?.message}
                    hint="Lowercase letters, numbers, and hyphens only. Reserved: admin, www"
                    disabled={createMutation.isPending}
                    {...field}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, "")
                      )
                    }
                  />
                )}
              />
              <Controller
                name="email"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextInput
                    id="org-email"
                    label="Owner email"
                    type="email"
                    required
                    error={fieldState.error?.message}
                    disabled={createMutation.isPending}
                    autoComplete="off"
                    {...field}
                  />
                )}
              />
              <Controller
                name="username"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextInput
                    id="org-username"
                    label="Username"
                    optional
                    error={fieldState.error?.message}
                    hint="Leave blank to use the owner email"
                    disabled={createMutation.isPending}
                    autoComplete="off"
                    {...field}
                    value={field.value ?? ""}
                  />
                )}
              />
              <Controller
                name="password"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextInput
                    id="org-password"
                    label="Owner password"
                    type="password"
                    required
                    error={fieldState.error?.message}
                    disabled={createMutation.isPending}
                    autoComplete="new-password"
                    {...field}
                  />
                )}
              />
              <Controller
                name="address"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextInput
                    id="org-address"
                    label="Address"
                    required
                    error={fieldState.error?.message}
                    disabled={createMutation.isPending}
                    {...field}
                  />
                )}
              />
              <Controller
                name="planId"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextSelect
                    id="org-plan"
                    label="Plan"
                    required
                    error={fieldState.error?.message}
                    disabled={createMutation.isPending}
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      createForm.setValue("planPriceId", "");
                    }}
                  >
                    <option value="" disabled>
                      Select plan
                    </option>
                    {activePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                        {p.paymentRequired ? "" : " (free)"}
                      </option>
                    ))}
                  </TextSelect>
                )}
              />
              <Controller
                name="planPriceId"
                control={createForm.control}
                render={({ field, fieldState }) => (
                  <TextSelect
                    id="org-price"
                    label="Plan price"
                    required
                    error={fieldState.error?.message}
                    disabled={createMutation.isPending || !createPlanId}
                    {...field}
                  >
                    <option value="" disabled>
                      Select price
                    </option>
                    {createPrices
                      .filter((p) => p.active !== false)
                      .map((p) => (
                        <option key={p.id} value={p.id} disabled={!p.id}>
                          {p.durationInMonths}m · {p.currency} {p.price}
                        </option>
                      ))}
                  </TextSelect>
                )}
              />
            </form>
          </>
        )}
      </Drawer>

      {/* Plan change drawer (row action) */}
      <Drawer
        open={!!changeOrg}
        onClose={closeChange}
        title="Change plan"
        description={
          changeOrg
            ? `${changeOrg.name} · ${changeOrg.code}`
            : "Select a new plan and price for this gym."
        }
        size="sm"
        dirty={changeForm.formState.isDirty && !changeMutation.isPending && !polling}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeChange}
              disabled={changeMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="change-plan-form"
              className="btn btn-primary"
              disabled={changeMutation.isPending || polling}
            >
              {changeMutation.isPending ? "Submitting…" : "Change plan"}
            </button>
          </>
        }
      >
        {changeError ? (
          <Alert variant="error" live="assertive">
            {changeError}
          </Alert>
        ) : null}
        {changeSuccess ? (
          <Alert variant="success">{changeSuccess}</Alert>
        ) : null}
        {event ? (
          <Alert variant="warning">
            Status: <strong>{event.status}</strong>
            {polling ? " — updating…" : ""}
          </Alert>
        ) : null}
        <form
          id="change-plan-form"
          className="stack-form"
          noValidate
          aria-busy={changeMutation.isPending || polling}
          onSubmit={changeForm.handleSubmit((values) => {
            setChangeError(null);
            setChangeSuccess(null);
            setEvent(null);
            stopPolling();
            changeMutation.mutate(values);
          })}
        >
          <Controller
            name="organisationId"
            control={changeForm.control}
            render={({ field }) => (
              <input type="hidden" {...field} />
            )}
          />
          <Controller
            name="planId"
            control={changeForm.control}
            render={({ field, fieldState }) => (
              <TextSelect
                id="change-plan"
                label="Plan"
                required
                error={fieldState.error?.message}
                disabled={changeMutation.isPending || polling}
                {...field}
                onChange={(e) => {
                  field.onChange(e);
                  changeForm.setValue("planPriceId", "");
                }}
              >
                <option value="" disabled>
                  Select plan
                </option>
                {activePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </TextSelect>
            )}
          />
          <Controller
            name="planPriceId"
            control={changeForm.control}
            render={({ field, fieldState }) => (
              <TextSelect
                id="change-price"
                label="Plan price"
                required
                error={fieldState.error?.message}
                disabled={
                  changeMutation.isPending || polling || !changePlanId
                }
                {...field}
              >
                <option value="" disabled>
                  Select price
                </option>
                {changePrices.map((p) => (
                  <option key={p.id} value={p.id} disabled={!p.id}>
                    {p.durationInMonths}m · {p.currency} {p.price}
                  </option>
                ))}
              </TextSelect>
            )}
          />
        </form>
      </Drawer>
    </div>
  );
}
