"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { TableSkeleton } from "@/components/QueryState";
import { Alert } from "@/components/ui/Alert";
import { Drawer } from "@/components/ui/Drawer";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TextInput, TextSelect } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  assignRoleToUser,
  createUser,
  getErrorMessage,
  getRoles,
  getUsers,
  issueSetupCode,
} from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  assignRoleSchema,
  createUserSchema,
  type AssignRoleFormValues,
  type CreateUserFormValues,
} from "@/lib/schemas/user";
import type { BackofficeUser, SetupCodeResponse } from "@/lib/types";

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [assignUser, setAssignUser] = useState<BackofficeUser | null>(null);
  const [banner, setBanner] = useState<{
    variant: "success" | "error" | "warning";
    text: string;
  } | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [issued, setIssued] = useState<
    (SetupCodeResponse & { username: string }) | null
  >(null);
  const [codeBusyId, setCodeBusyId] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: queryKeys.users,
    queryFn: getUsers,
  });
  const rolesQuery = useQuery({
    queryKey: queryKeys.roles,
    queryFn: getRoles,
  });

  const users = usersQuery.data ?? [];
  const roles = useMemo(
    () => (rolesQuery.data ?? []).filter((r) => r.type === "BACKOFFICE"),
    [rolesQuery.data]
  );

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { username: "", email: "", roleIds: [] },
  });

  const assignForm = useForm<AssignRoleFormValues>({
    resolver: zodResolver(assignRoleSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { userId: "", roleId: "" },
  });

  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: async () => {
      setBanner({
        variant: "success",
        text: "User created. Issue a setup code and share it privately so they can set a password.",
      });
      setIssued(null);
      setCreateError(null);
      createForm.reset({ username: "", email: "", roleIds: [] });
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
    onError: (err) => setCreateError(getErrorMessage(err)),
  });

  const assignMutation = useMutation({
    mutationFn: (values: AssignRoleFormValues) =>
      assignRoleToUser(values.roleId, values.userId),
    onSuccess: async () => {
      setBanner({ variant: "success", text: "Role assigned." });
      setAssignError(null);
      setAssignUser(null);
      assignForm.reset({ userId: "", roleId: "" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
    onError: (err) => setAssignError(getErrorMessage(err)),
  });

  const codeMutation = useMutation({
    mutationFn: (user: BackofficeUser) => issueSetupCode(user.id),
    onMutate: (user) => {
      setCodeBusyId(user.id);
      setBanner(null);
    },
    onSuccess: (res, user) => {
      setIssued({ ...res, username: user.username });
      setBanner({
        variant: "warning",
        text: "Setup code issued. Share it privately with the user (expires in 30 minutes).",
      });
    },
    onError: (err) => {
      setBanner({ variant: "error", text: getErrorMessage(err) });
    },
    onSettled: () => setCodeBusyId(null),
  });

  function openCreate() {
    setCreateError(null);
    setBanner(null);
    createForm.reset({ username: "", email: "", roleIds: [] });
    setCreateOpen(true);
  }

  function closeCreate() {
    setCreateOpen(false);
    createForm.reset({ username: "", email: "", roleIds: [] });
    setCreateError(null);
  }

  function openAssign(user: BackofficeUser) {
    setAssignError(null);
    setBanner(null);
    setAssignUser(user);
    assignForm.reset({ userId: user.id, roleId: "" });
  }

  function closeAssign() {
    setAssignUser(null);
    assignForm.reset({ userId: "", roleId: "" });
    setAssignError(null);
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setBanner({
        variant: "error",
        text: "Could not copy. Select the code and copy manually.",
      });
    }
  }

  const loading = usersQuery.isLoading || rolesQuery.isLoading;
  const loadError = usersQuery.error || rolesQuery.error;

  if (loading) {
    return (
      <div className="org-page">
        <PageHeader
          title="Backoffice users"
          subtitle="Manage backoffice users and first-login setup codes."
        />
        <TableSkeleton rows={6} columns={5} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="org-page">
        <PageHeader title="Backoffice users" />
        <ErrorState
          title="Failed to load users"
          error={loadError}
          onRetry={() => {
            void usersQuery.refetch();
            void rolesQuery.refetch();
          }}
        />
      </div>
    );
  }

  return (
    <div className="org-page">
      <PageHeader
        title="Backoffice users"
        subtitle="Manage backoffice users and first-login setup codes."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreate}
          >
            Create user
          </button>
        }
      />

      {banner ? <Alert variant={banner.variant}>{banner.text}</Alert> : null}

      {issued ? (
        <div
          className="alert alert-warning setup-code-box"
          role="status"
          aria-live="polite"
        >
          <strong>Setup code for {issued.username}</strong>
          <div className="btn-row">
            <code className="setup-code">{issued.setupCode}</code>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void copyText(issued.setupCode)}
            >
              Copy code
            </button>
          </div>
          <small style={{ color: "var(--text-muted)" }}>
            Expires {new Date(issued.expiresAt).toLocaleString()}
          </small>
        </div>
      ) : null}

      <section className="org-list-card" aria-labelledby="users-heading">
        <div className="org-list-toolbar">
          <h3 id="users-heading">Users</h3>
          <span className="badge badge-blue">{users.length} total</span>
        </div>

        {!users.length ? (
          <div style={{ padding: 24 }}>
            <EmptyState
              title="No users yet"
              description="Create a backoffice user to get started."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openCreate}
                >
                  Create user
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
                  <th scope="col">Username</th>
                  <th scope="col">Email</th>
                  <th scope="col">Password</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const codeBusy = codeBusyId === u.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="org-name">{u.username}</div>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className={`badge ${
                            u.passwordStatus === "NOT_SET"
                              ? "badge-amber"
                              : "badge-green"
                          }`}
                        >
                          {u.passwordStatus === "NOT_SET"
                            ? "Not set"
                            : u.passwordStatus === "SET"
                              ? "Set"
                              : u.passwordStatus || "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            u.active === false ? "badge-amber" : "badge-green"
                          }`}
                        >
                          {u.active === false ? "Inactive" : "Active"}
                        </span>
                      </td>
                      <td>
                        <div className="org-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openAssign(u)}
                          >
                            Assign role
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            disabled={codeBusy || codeMutation.isPending}
                            onClick={() => codeMutation.mutate(u)}
                          >
                            {codeBusy ? "Issuing…" : "Issue setup code"}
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
        title="Create user"
        description="After creating, issue a setup code so the user can set their password."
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
              form="create-user-form"
              className="btn btn-primary"
              disabled={createMutation.isPending || !roles.length}
            >
              {createMutation.isPending ? "Creating…" : "Create user"}
            </button>
          </>
        }
      >
        {createError ? (
          <Alert variant="error" live="assertive">
            {createError}
          </Alert>
        ) : null}
        {!roles.length ? (
          <Alert variant="warning">
            No roles available yet. Create a role under Backoffice roles first.
          </Alert>
        ) : null}
        <form
          id="create-user-form"
          className="stack-form"
          noValidate
          aria-busy={createMutation.isPending}
          onSubmit={createForm.handleSubmit((values) => {
            setCreateError(null);
            setBanner(null);
            setIssued(null);
            createMutation.mutate({
              username: values.username.trim(),
              email: values.email.trim(),
              roleIds: values.roleIds,
            });
          })}
        >
          <Controller
            name="username"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="user-username"
                label="Username"
                required
                placeholder="agent01"
                autoComplete="off"
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
              />
            )}
          />
          <Controller
            name="email"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <TextInput
                id="user-email"
                label="Email"
                type="email"
                required
                placeholder="agent@example.com"
                autoComplete="off"
                error={fieldState.error?.message}
                disabled={createMutation.isPending}
                {...field}
              />
            )}
          />
          <Controller
            name="roleIds"
            control={createForm.control}
            render={({ field, fieldState }) => (
              <div
                className={`field ${fieldState.error ? "field-has-error" : ""}`}
              >
                <div className="field-label">
                  Roles <span className="field-required">*</span>
                </div>
                <div className="permission-grid">
                  {roles.map((r) => {
                    const checked = field.value.includes(r.id);
                    return (
                      <label key={r.id} className="permission-item check-row">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={createMutation.isPending}
                          onChange={() => {
                            const next = checked
                              ? field.value.filter((id) => id !== r.id)
                              : [...field.value, r.id];
                            field.onChange(next);
                          }}
                        />
                        <span>
                          <strong>{r.name}</strong>
                        </span>
                      </label>
                    );
                  })}
                </div>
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
        open={!!assignUser}
        onClose={closeAssign}
        title="Assign role"
        description={
          assignUser
            ? `${assignUser.username} · ${assignUser.email}`
            : undefined
        }
        size="sm"
        dirty={assignForm.formState.isDirty && !assignMutation.isPending}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeAssign}
              disabled={assignMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="assign-role-form"
              className="btn btn-primary"
              disabled={assignMutation.isPending || !roles.length}
            >
              {assignMutation.isPending ? "Assigning…" : "Assign"}
            </button>
          </>
        }
      >
        {assignError ? (
          <Alert variant="error" live="assertive">
            {assignError}
          </Alert>
        ) : null}
        <form
          id="assign-role-form"
          className="stack-form"
          noValidate
          aria-busy={assignMutation.isPending}
          onSubmit={assignForm.handleSubmit((values) => {
            setAssignError(null);
            setBanner(null);
            assignMutation.mutate(values);
          })}
        >
          <Controller
            name="userId"
            control={assignForm.control}
            render={({ field }) => <input type="hidden" {...field} />}
          />
          <Controller
            name="roleId"
            control={assignForm.control}
            render={({ field, fieldState }) => (
              <TextSelect
                id="assign-role"
                label="Role"
                required
                error={fieldState.error?.message}
                disabled={assignMutation.isPending || !roles.length}
                {...field}
              >
                <option value="" disabled>
                  Select role
                </option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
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
