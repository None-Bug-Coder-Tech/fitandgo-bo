"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { TableSkeleton } from "@/components/QueryState";
import { Alert } from "@/components/ui/Alert";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TextInput } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { createDiscount, getDiscounts, getErrorMessage } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  createDiscountSchema,
  type CreateDiscountFormValues,
} from "@/lib/schemas/discount";

const defaults = (): CreateDiscountFormValues => ({
  name: "",
  percentage: 10,
});

export default function DiscountsPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [banner, setBanner] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const discountsQuery = useQuery({
    queryKey: queryKeys.discounts,
    queryFn: getDiscounts,
  });

  const items = discountsQuery.data ?? [];

  const createForm = useForm<CreateDiscountFormValues>({
    resolver: zodResolver(createDiscountSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: defaults(),
  });

  const createMutation = useMutation({
    mutationFn: createDiscount,
    onSuccess: async () => {
      setBanner({
        variant: "success",
        text: "Discount created. You can attach it to a plan from Plans.",
      });
      setCreateError(null);
      createForm.reset(defaults());
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.discounts });
    },
    onError: (err) => setCreateError(getErrorMessage(err)),
  });

  function openCreate() {
    setCreateError(null);
    setBanner(null);
    createForm.reset(defaults());
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    createForm.reset(defaults());
    setCreateError(null);
  }

  if (discountsQuery.isLoading) {
    return (
      <div className="org-page">
        <PageHeader
          title="Discounts"
          subtitle="Create percentage discounts for subscription plans."
        />
        <TableSkeleton rows={5} columns={3} />
      </div>
    );
  }

  if (discountsQuery.error) {
    return (
      <div className="org-page">
        <PageHeader title="Discounts" />
        <ErrorState
          title="Failed to load discounts"
          error={discountsQuery.error}
          onRetry={() => void discountsQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="org-page">
      <PageHeader
        title="Discounts"
        subtitle="Create percentage discounts for subscription plans."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
          >
            Create discount
          </button>
        }
      />

      {banner ? <Alert variant={banner.variant}>{banner.text}</Alert> : null}

      <section className="org-list-card" aria-labelledby="discounts-heading">
        <div className="org-list-toolbar">
          <h3 id="discounts-heading">Master list</h3>
          <span className="badge badge-blue">{items.length} total</span>
        </div>

        {!items.length ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No discounts yet"
              description="Create a discount, then attach it to a plan."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openCreate}
                >
                  Create discount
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
                  <th scope="col">Name</th>
                  <th scope="col">Percentage</th>
                  <th scope="col">Id</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="org-name">{d.name}</div>
                    </td>
                    <td>
                      <span className="badge badge-blue">{d.percentage}%</span>
                    </td>
                    <td>
                      <code className="org-meta" title={d.id}>
                        {d.id.slice(0, 8)}…
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer
        open={createOpen}
        onClose={closeCreate}
        title="Create discount"
        description="Enter a name and percentage (1–100)."
        size="sm"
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
              form="create-discount-form"
              className="btn btn-primary"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Creating…" : "Create"}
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
          id="create-discount-form"
          className="stack-form"
          noValidate
          aria-busy={createMutation.isPending}
          onSubmit={createForm.handleSubmit((values) => {
            setCreateError(null);
            setBanner(null);
            createMutation.mutate({
              name: values.name.trim(),
              percentage: values.percentage,
            });
          })}
        >
          <Controller
            name="name"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="discount-name"
                label="Name"
                required
                placeholder="Launch offer"
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
              />
            )}
          />
          <Controller
            name="percentage"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="discount-pct"
                label="Percentage"
                type="number"
                min={0.01}
                max={100}
                step="0.01"
                required
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
                value={Number.isFinite(field.value) ? field.value : ""}
                onChange={(e) => field.onChange(Number(e.target.value))}
              />
            )}
          />
        </form>
      </Drawer>
    </div>
  );
}
