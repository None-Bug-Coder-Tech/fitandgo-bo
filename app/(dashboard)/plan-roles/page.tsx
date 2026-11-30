"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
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
  createPlanRole,
  getErrorMessage,
  getPlanRolePermissionOptions,
  getPlanRoles,
  updatePlanRolePermissions,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  createPlanRoleSchema,
  updatePermissionsSchema,
  type CreatePlanRoleFormValues,
  type UpdatePermissionsFormValues,
} from "@/lib/schemas/role";
import type { PlanRole } from "@/lib/types";

export default function PlanRolesPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<PlanRole | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    variant: "success" | "error" | "warning";
    text: string;
  } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const rolesQuery = useQuery({
    queryKey: queryKeys.planRoles,
    queryFn: getPlanRoles,
  });
  const permsQuery = useQuery({
    queryKey: queryKeys.planRolePermissionOptions,
    queryFn: getPlanRolePermissionOptions,
  });

  const roles = rolesQuery.data ?? [];
  const options = permsQuery.data ?? [];

  const createForm = useForm<CreatePlanRoleFormValues>({
    resolver: zodResolver(createPlanRoleSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { name: "", description: "", permissionIds: [] },
  });

  const editForm = useForm<UpdatePermissionsFormValues>({
    resolver: zodResolver(updatePermissionsSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { roleId: "", permissionIds: [] },
  });

  const createMutation = useMutation({
    mutationFn: createPlanRole,
    onSuccess: async () => {
      setBanner({ variant: "success", text: "External plan role created." });
      setCreateError(null);
      createForm.reset({
        name: "",
        description: "",
        permissionIds: withMandatorySelected(options),
      });
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.planRoles });
    },
    onError: (err) => setCreateError(getErrorMessage(err)),
  });

  const editMutation = useMutation({
    mutationFn: (values: UpdatePermissionsFormValues) =>
      updatePlanRolePermissions(values.roleId, {
        permissionIds: withMandatorySelected(options, values.permissionIds),
      }),
    onSuccess: async (_data, values) => {
      setBanner({
        variant: "success",
        text: "Permissions updated. Gyms on this role will receive the changes shortly.",
      });
      setEditError(null);
      setSyncingId(values.roleId);
      setEditRole(null);
      editForm.reset({ roleId: "", permissionIds: [] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.planRoles });
      window.setTimeout(() => setSyncingId(null), 8000);
    },
    onError: (err) => setEditError(getErrorMessage(err)),
  });

  function openCreate() {
    setCreateError(null);
    setBanner(null);
    createForm.reset({
      name: "",
      description: "",
      permissionIds: withMandatorySelected(options),
    });
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    createForm.reset({ name: "", description: "", permissionIds: [] });
    setCreateError(null);
  }

  function openEdit(role: PlanRole) {
    setEditError(null);
    setBanner(null);
    const ids =
      role.permissionIds ?? role.permissions?.map((p) => p.id) ?? [];
    setEditRole(role);
    editForm.reset({
      roleId: role.id,
      permissionIds: withMandatorySelected(options, ids),
    });
  }

  function closeEdit() {
    setEditRole(null);
    editForm.reset({ roleId: "", permissionIds: [] });
    setEditError(null);
  }

  const loading = rolesQuery.isLoading || permsQuery.isLoading;
  const loadError = rolesQuery.error || permsQuery.error;

  if (loading) {
    return (
      <div className="org-page">
        <PageHeader
          title="External plan roles"
          subtitle="Permissions gym owners receive with a subscription plan."
        />
        <TableSkeleton rows={5} columns={4} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="org-page">
        <PageHeader title="External plan roles" />
        <ErrorState
          title="Failed to load external roles"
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
        title="External plan roles"
        subtitle="Permissions gym owners receive with a subscription plan."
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

      <section className="org-list-card" aria-labelledby="plan-roles-heading">
        <div className="org-list-toolbar">
          <h3 id="plan-roles-heading">Plan roles</h3>
          <span className="badge badge-blue">{roles.length} total</span>
        </div>

        {!roles.length ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No external roles yet"
              description="Create a role to link with subscription plans."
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
                  <th scope="col">Description</th>
                  <th scope="col">Permissions</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id}>
                    <td>
                      <div className="org-name">{role.name}</div>
                    </td>
                    <td>
                      <span className="org-meta">
                        {role.description || "—"}
                      </span>
                    </td>
                    <td>
                      {role.permissionIds?.length ??
                        role.permissions?.length ??
                        "—"}
                    </td>
                    <td>
                      {syncingId === role.id ? (
                        <span className="badge badge-amber">
                          Updating…
                        </span>
                      ) : (
                        <span className="badge badge-green">Ready</span>
                      )}
                    </td>
                    <td>
                      <div className="org-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => openEdit(role)}
                        >
                          Edit permissions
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

      <Drawer
        open={createOpen}
        onClose={closeCreate}
        title="Create external role"
        description="Choose a name and the gym-owner permissions for this role."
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
              form="create-plan-role-form"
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
          id="create-plan-role-form"
          className="stack-form"
          noValidate
          aria-busy={createMutation.isPending}
          onSubmit={createForm.handleSubmit((values) => {
            setCreateError(null);
            setBanner(null);
            createMutation.mutate({
              name: values.name.trim(),
              description: values.description?.trim() || undefined,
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
                id="plan-role-name"
                label="Name"
                required
                placeholder="Gym Starter"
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
                id="plan-role-desc"
                label="Description"
                optional
                placeholder="Owner features"
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
                value={field.value ?? ""}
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

      <Drawer
        open={!!editRole}
        onClose={closeEdit}
        title="Edit permissions"
        description={
          editRole
            ? `Update permissions for ${editRole.name}.`
            : undefined
        }
        size="lg"
        dirty={editForm.formState.isDirty && !editMutation.isPending}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeEdit}
              disabled={editMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-plan-role-form"
              className="btn btn-primary"
              disabled={editMutation.isPending}
            >
              {editMutation.isPending ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        {editError ? (
          <Alert variant="error" live="assertive">
            {editError}
          </Alert>
        ) : null}
        <form
          id="edit-plan-role-form"
          className="stack-form"
          noValidate
          aria-busy={editMutation.isPending}
          onSubmit={editForm.handleSubmit((values) => {
            setEditError(null);
            setBanner(null);
            editMutation.mutate(values);
          })}
        >
          <Controller
            name="roleId"
            control={editForm.control}
            render={({ field }) => <input type="hidden" {...field} />}
          />
          <Controller
            name="permissionIds"
            control={editForm.control}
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
                  disabled={editMutation.isPending}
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
