"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { TableSkeleton } from "@/components/QueryState";
import { Alert } from "@/components/ui/Alert";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FormField, TextInput, TextSelect } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  attachPlanDiscount,
  createPlan,
  getDiscounts,
  getErrorMessage,
  getPlanRoles,
  getPlans,
  setPlanStatus,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  attachDiscountSchema,
  createPlanSchema,
  type AttachDiscountFormValues,
  type CreatePlanFormValues,
} from "@/lib/schemas/plan";
import type { Plan, PlanPrice } from "@/lib/types";

const emptyPrice = (): CreatePlanFormValues["pricing"][number] => ({
  durationInMonths: 1,
  price: 999,
  currency: "INR",
  active: true,
});

const createDefaults = (): CreatePlanFormValues => ({
  code: "PRO",
  name: "",
  description: "",
  planRoleId: "",
  trialDays: 0,
  paymentRequired: true,
  active: true,
  pricing: [emptyPrice()],
});

function formatPriceChip(p: PlanPrice): string {
  const cur = (p.currency || "INR").toUpperCase();
  return `${p.durationInMonths}m · ${cur} ${p.price}`;
}

export default function PlansPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [attachPlan, setAttachPlan] = useState<Plan | null>(null);
  const [banner, setBanner] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: queryKeys.plans,
    queryFn: getPlans,
  });
  const rolesQuery = useQuery({
    queryKey: queryKeys.planRoles,
    queryFn: getPlanRoles,
  });
  const discountsQuery = useQuery({
    queryKey: queryKeys.discounts,
    queryFn: getDiscounts,
  });

  const plans = plansQuery.data ?? [];
  const planRoles = rolesQuery.data ?? [];
  const discounts = discountsQuery.data ?? [];

  const createForm = useForm<CreatePlanFormValues>({
    resolver: zodResolver(createPlanSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: createDefaults(),
  });

  const { fields, append, remove } = useFieldArray({
    control: createForm.control,
    name: "pricing",
  });

  const attachForm = useForm<AttachDiscountFormValues>({
    resolver: zodResolver(attachDiscountSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { planId: "", discountId: "" },
  });

  const createMutation = useMutation({
    mutationFn: createPlan,
    onSuccess: async () => {
      setBanner({ variant: "success", text: "Plan created." });
      setCreateError(null);
      createForm.reset(createDefaults());
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
    },
    onError: (err) => {
      setCreateError(getErrorMessage(err));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ planId, active }: { planId: string; active: boolean }) =>
      setPlanStatus(planId, active),
    onMutate: ({ planId }) => {
      setStatusBusyId(planId);
      setBanner(null);
    },
    onSuccess: async (_data, vars) => {
      setBanner({
        variant: "success",
        text: vars.active ? "Plan activated." : "Plan deactivated.",
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
    },
    onError: (err) => {
      setBanner({ variant: "error", text: getErrorMessage(err) });
    },
    onSettled: () => {
      setStatusBusyId(null);
    },
  });

  const attachMutation = useMutation({
    mutationFn: (values: AttachDiscountFormValues) =>
      attachPlanDiscount(values.planId, { discountId: values.discountId }),
    onSuccess: async () => {
      setBanner({ variant: "success", text: "Discount attached." });
      setAttachError(null);
      setAttachPlan(null);
      attachForm.reset({ planId: "", discountId: "" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.plans });
    },
    onError: (err) => {
      setAttachError(getErrorMessage(err));
    },
  });

  function openCreate() {
    setCreateError(null);
    setBanner(null);
    const defaults = createDefaults();
    if (planRoles[0]) defaults.planRoleId = planRoles[0].id;
    createForm.reset(defaults);
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    createForm.reset(createDefaults());
    setCreateError(null);
  }

  function openAttach(plan: Plan) {
    setAttachError(null);
    setBanner(null);
    setAttachPlan(plan);
    attachForm.reset({ planId: plan.id, discountId: "" });
  }

  function closeAttach() {
    setAttachPlan(null);
    attachForm.reset({ planId: "", discountId: "" });
    setAttachError(null);
  }

  function toggleActive(plan: Plan) {
    const next = !plan.active;
    const label = next ? "Activate" : "Deactivate";
    const ok = window.confirm(`${label} plan ${plan.code}?`);
    if (!ok) return;
    statusMutation.mutate({ planId: plan.id, active: next });
  }

  const loading =
    plansQuery.isLoading || rolesQuery.isLoading || discountsQuery.isLoading;
  const loadError =
    plansQuery.error || rolesQuery.error || discountsQuery.error;

  function refetchAll() {
    void plansQuery.refetch();
    void rolesQuery.refetch();
    void discountsQuery.refetch();
  }

  if (loading) {
    return (
      <div className="org-page">
        <PageHeader
          title="Plans"
          subtitle="Manage subscription plans and pricing."
        />
        <TableSkeleton rows={6} columns={6} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="org-page">
        <PageHeader title="Plans" />
        <ErrorState
          title="Failed to load plans"
          error={loadError}
          onRetry={refetchAll}
        />
      </div>
    );
  }

  return (
    <div className="org-page">
      <PageHeader
        title="Plans"
        subtitle="Manage subscription plans and pricing."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
          >
            Create plan
          </button>
        }
      />

      {banner ? (
        <Alert variant={banner.variant}>{banner.text}</Alert>
      ) : null}

      <section className="org-list-card" aria-labelledby="plans-list-heading">
        <div className="org-list-toolbar">
          <h3 id="plans-list-heading">Catalog</h3>
          <span className="badge badge-blue">{plans.length} total</span>
        </div>

        {!plans.length ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No plans yet"
              description="Create a subscription plan to get started."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openCreate}
                >
                  Create plan
                </button>
              }
            />
          </div>
        ) : (
          <div
            className="table-container"
            style={{ border: "none", borderRadius: 0 }}
          >
            <table className="data-table org-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Name</th>
                  <th scope="col">Pricing</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => {
                  const busy = statusBusyId === plan.id;
                  return (
                    <tr key={plan.id}>
                      <td>
                        <code title={plan.code}>{plan.code}</code>
                      </td>
                      <td>
                        <div className="org-name">{plan.name}</div>
                        <div className="org-meta">
                          Trial {plan.trialDays}d ·{" "}
                          {plan.paymentRequired ? "Paid" : "Free"}
                        </div>
                      </td>
                      <td>
                        <div className="price-chips">
                          {(plan.pricing || []).map((p, i) => (
                            <span
                              key={p.id ?? i}
                              className={`price-chip${p.active === false ? " price-chip-off" : ""}`}
                              title={
                                p.active === false
                                  ? `${formatPriceChip(p)} (inactive)`
                                  : formatPriceChip(p)
                              }
                            >
                              {formatPriceChip(p)}
                            </span>
                          ))}
                          {!plan.pricing?.length ? (
                            <span className="org-meta">—</span>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${plan.active ? "badge-green" : "badge-amber"}`}
                        >
                          {plan.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="org-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={busy || statusMutation.isPending}
                            onClick={() => openAttach(plan)}
                          >
                            Attach discount
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={busy || statusMutation.isPending}
                            onClick={() => toggleActive(plan)}
                          >
                            {busy
                              ? "…"
                              : plan.active
                                ? "Deactivate"
                                : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer
        open={createOpen}
        onClose={closeCreate}
        title="Create plan"
        description="Set code, pricing, trial days, and the external role for gym owners."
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
              form="create-plan-form"
              className="btn btn-primary"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Creating…" : "Create plan"}
            </button>
          </>
        }
      >
        {createError ? (
          <Alert variant="error" live="assertive">
            {createError}
          </Alert>
        ) : null}
        <form
          id="create-plan-form"
          className="stack-form"
          noValidate
          aria-busy={createMutation.isPending}
          onSubmit={createForm.handleSubmit((values) => {
            setCreateError(null);
            setBanner(null);
            createMutation.mutate({
              code: values.code.trim().toUpperCase(),
              name: values.name.trim(),
              description: values.description?.trim() || undefined,
              planRoleId: values.planRoleId,
              trialDays: values.trialDays,
              paymentRequired: values.paymentRequired,
              active: values.active,
              pricing: values.pricing.map((row) => ({
                durationInMonths: row.durationInMonths,
                price: row.price,
                currency: row.currency.trim().toUpperCase(),
                active: row.active,
              })),
            });
          })}
        >
          <Controller
            name="code"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="plan-code"
                label="Code"
                required
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
                onChange={(e) =>
                  field.onChange(e.target.value.toUpperCase())
                }
              />
            )}
          />
          <Controller
            name="name"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="plan-name"
                label="Name"
                required
                placeholder="Pro Gym"
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
              />
            )}
          />
          <Controller
            name="description"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="plan-description"
                label="Description"
                optional
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
                value={field.value ?? ""}
              />
            )}
          />
          <Controller
            name="planRoleId"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextSelect
                id="plan-role"
                label="External role"
                required
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
              >
                <option value="" disabled>
                  Select role
                </option>
                {planRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </TextSelect>
            )}
          />
          <Controller
            name="trialDays"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="plan-trial"
                label="Trial days"
                type="number"
                min={0}
                required
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
                value={Number.isFinite(field.value) ? field.value : 0}
                onChange={(e) => field.onChange(Number(e.target.value))}
              />
            )}
          />
          <div className="check-group" role="group" aria-label="Plan flags">
            <Controller
              name="paymentRequired"
              control={createForm.control}
              render={({ field }) => (
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={field.value}
                    disabled={createMutation.isPending}
                    onChange={(e) => field.onChange(e.target.checked)}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    name={field.name}
                  />
                  Payment required
                </label>
              )}
            />
            <Controller
              name="active"
              control={createForm.control}
              render={({ field }) => (
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={field.value}
                    disabled={createMutation.isPending}
                    onChange={(e) => field.onChange(e.target.checked)}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    name={field.name}
                  />
                  Active
                </label>
              )}
            />
          </div>

          <div className="field-label">Pricing rows</div>
          {createForm.formState.errors.pricing?.root?.message ||
          createForm.formState.errors.pricing?.message ? (
            <span className="field-error" role="alert">
              {createForm.formState.errors.pricing.root?.message ||
                createForm.formState.errors.pricing.message}
            </span>
          ) : null}

          {fields.map((row, idx) => (
            <div key={row.id} className="price-row-block">
              <div className="price-row">
                <Controller
                  name={`pricing.${idx}.durationInMonths`}
                  control={createForm.control}
                  render={({ field, fieldState }) => (
                    <FormField
                      id={`plan-months-${idx}`}
                      label="Months"
                      required
                      error={fieldState.error?.message}
                    >
                      <input
                        id={`plan-months-${idx}`}
                        type="number"
                        min={1}
                        disabled={createMutation.isPending}
                        aria-invalid={fieldState.error ? true : undefined}
                        {...field}
                        value={
                          Number.isFinite(field.value) ? field.value : ""
                        }
                        onChange={(e) =>
                          field.onChange(Number(e.target.value))
                        }
                      />
                    </FormField>
                  )}
                />
                <Controller
                  name={`pricing.${idx}.price`}
                  control={createForm.control}
                  render={({ field, fieldState }) => (
                    <FormField
                      id={`plan-price-${idx}`}
                      label="Price"
                      required
                      error={fieldState.error?.message}
                    >
                      <input
                        id={`plan-price-${idx}`}
                        type="number"
                        min={0}
                        step="0.01"
                        disabled={createMutation.isPending}
                        aria-invalid={fieldState.error ? true : undefined}
                        {...field}
                        value={
                          Number.isFinite(field.value) ? field.value : ""
                        }
                        onChange={(e) =>
                          field.onChange(Number(e.target.value))
                        }
                      />
                    </FormField>
                  )}
                />
                <Controller
                  name={`pricing.${idx}.currency`}
                  control={createForm.control}
                  render={({ field, fieldState }) => (
                    <FormField
                      id={`plan-currency-${idx}`}
                      label="Currency"
                      required
                      error={fieldState.error?.message}
                    >
                      <input
                        id={`plan-currency-${idx}`}
                        disabled={createMutation.isPending}
                        aria-invalid={fieldState.error ? true : undefined}
                        {...field}
                        onChange={(e) =>
                          field.onChange(e.target.value.toUpperCase())
                        }
                      />
                    </FormField>
                  )}
                />
              </div>
              <div className="price-row-footer">
                <Controller
                  name={`pricing.${idx}.active`}
                  control={createForm.control}
                  render={({ field }) => (
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={field.value}
                        disabled={createMutation.isPending}
                        onChange={(e) => field.onChange(e.target.checked)}
                        onBlur={field.onBlur}
                        ref={field.ref}
                        name={field.name}
                      />
                      Active
                    </label>
                  )}
                />
                {fields.length > 1 ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={createMutation.isPending}
                    onClick={() => remove(idx)}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          ))}

          <button
            type="button"
            className="btn btn-ghost"
            disabled={createMutation.isPending}
            onClick={() => append(emptyPrice())}
          >
            Add price row
          </button>
        </form>
      </Drawer>

      <Drawer
        open={!!attachPlan}
        onClose={closeAttach}
        title="Attach discount"
        description={
          attachPlan
            ? `${attachPlan.code} · ${attachPlan.name}`
            : "Link a discount to this plan."
        }
        size="sm"
        dirty={attachForm.formState.isDirty && !attachMutation.isPending}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeAttach}
              disabled={attachMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="attach-discount-form"
              className="btn btn-primary"
              disabled={attachMutation.isPending || !discounts.length}
            >
              {attachMutation.isPending ? "Attaching…" : "Attach"}
            </button>
          </>
        }
      >
        {attachError ? (
          <Alert variant="error" live="assertive">
            {attachError}
          </Alert>
        ) : null}
        {!discounts.length ? (
          <Alert variant="warning">
            No discounts yet. Create one on the Discounts page first.
          </Alert>
        ) : null}
        <form
          id="attach-discount-form"
          className="stack-form"
          noValidate
          aria-busy={attachMutation.isPending}
          onSubmit={attachForm.handleSubmit((values) => {
            setAttachError(null);
            setBanner(null);
            attachMutation.mutate(values);
          })}
        >
          <Controller
            name="planId"
            control={attachForm.control}
            render={({ field }) => <input type="hidden" {...field} />}
          />
          <Controller
            name="discountId"
            control={attachForm.control}
            render={({ field, fieldState }) => (
              <TextSelect
                id="attach-discount"
                label="Discount"
                required
                error={fieldState.error?.message}
                disabled={attachMutation.isPending || !discounts.length}
                {...field}
              >
                <option value="" disabled>
                  Select discount
                </option>
                {discounts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.percentage}%)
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
