"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import PermissionPicker, {
  withMandatorySelected,
} from "@/components/PermissionPicker";
import { TableSkeleton } from "@/components/QueryState";
import { Alert } from "@/components/ui/Alert";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TextInput } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  createRole,
  getErrorMessage,
  getPermissionOptions,
  getRoles,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  createBackofficeRoleSchema,
  type CreateBackofficeRoleFormValues,
} from "@/lib/schemas/role";

export default function RolesPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [banner, setBanner] = useState<{
    variant: "success" | "error";
    text: string;
  } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles,
    queryFn: getRoles,
  });
  const permsQuery = useQuery({
    queryKey: queryKeys.permissionOptions,
    queryFn: getPermissionOptions,
  });

  const options = permsQuery.data ?? [];
  const roles = useMemo(
    () => (rolesQuery.data ?? []).filter((r) => r.type === "BACKOFFICE"),
    [rolesQuery.data]
  );

  const createForm = useForm<CreateBackofficeRoleFormValues>({
    resolver: zodResolver(createBackofficeRoleSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { name: "", permissionIds: [] },
  });

  const createMutation = useMutation({
    mutationFn: createRole,
    onSuccess: async () => {
      setBanner({ variant: "success", text: "Role created." });
      setCreateError(null);
      createForm.reset({
        name: "",
        permissionIds: withMandatorySelected(options),
      });
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles });
    },
    onError: (err) => setCreateError(getErrorMessage(err)),
  });

  function openCreate() {
    setCreateError(null);
    setBanner(null);
    createForm.reset({
      name: "",
      permissionIds: withMandatorySelected(options),
    });
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    createForm.reset({ name: "", permissionIds: [] });
    setCreateError(null);
  }

  const loading = rolesQuery.isLoading || permsQuery.isLoading;
  const loadError = rolesQuery.error || permsQuery.error;

  if (loading) {
    return (
      <div className="org-page">
        <PageHeader
          title="Backoffice roles"
          subtitle="Manage internal admin roles and permissions."
        />
        <TableSkeleton rows={5} columns={3} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="org-page">
        <PageHeader title="Backoffice roles" />
        <ErrorState
          title="Failed to load roles"
          error={loadError}
          onRetry={() => {
            void rolesQuery.refetch();
            void permsQuery.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="org-page">
      <PageHeader
        title="Backoffice roles"
        subtitle="Manage internal admin roles and permissions."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
          >
            Create role
          </button>
        }
      />

      {banner ? <Alert variant={banner.variant}>{banner.text}</Alert> : null}

      <section className="org-list-card" aria-labelledby="roles-heading">
        <div className="org-list-toolbar">
          <h3 id="roles-heading">Existing roles</h3>
          <span className="badge badge-blue">{roles.length} total</span>
        </div>

        {!roles.length ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No roles yet"
              description="Create a role to assign to backoffice users."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openCreate}
                >
                  Create role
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
                  <th scope="col">Type</th>
                  <th scope="col">Permissions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id}>
                    <td>
                      <div className="org-name">{role.name}</div>
                    </td>
                    <td>
                      <span className="badge badge-blue">
                        {role.type || "BACKOFFICE"}
                      </span>
                    </td>
                    <td>
                      {role.permissionIds?.length ??
                        role.permissions?.length ??
                        "—"}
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
        title="Create role"
        description="Choose a name and the permissions this role should have."
        size="lg"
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
              form="create-role-form"
              className="btn btn-primary"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Creating…" : "Create role"}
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
          id="create-role-form"
          className="stack-form"
          noValidate
          aria-busy={createMutation.isPending}
          onSubmit={createForm.handleSubmit((values) => {
            setCreateError(null);
            setBanner(null);
            createMutation.mutate({
              name: values.name.trim(),
              type: "BACKOFFICE",
              permissionIds: withMandatorySelected(
                options,
                values.permissionIds
              ),
            });
          })}
        >
          <Controller
            name="name"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="role-name"
                label="Name"
                required
                placeholder="Sales"
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
              />
            )}
          />
          <Controller
            name="permissionIds"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <div
                className={`field ${fieldState.error ? "field-has-error" : ""}`}
              >
                <div className="field-label">
                  Permissions <span className="field-required">*</span>
                </div>
                <PermissionPicker
                  options={options}
                  selectedIds={field.value}
                  onChange={field.onChange}
                  disabled={createMutation.isPending}
                />
                {fieldState.error?.message ? (
                  <span className="field-error" role="alert">
                    {fieldState.error.message}
                  </span>
                ) : null}
              </div>
            )}
          />
        </form>
      </Drawer>
    </div>
  );
}
