"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { KeyRound, Trash, UserPlus, Users } from "lucide-react";
import {
  Alert,
  DangerButton,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  PrimaryButton,
  Select,
  Skeleton,
  Spinner,
  TextInput,
} from "@/components/admin/ui";

type Role = "ADMIN" | "EDITOR";

export default function AdminUsersPage() {
  const users = useQuery(api.users.list);
  const grantRole = useMutation(api.users.setRole);
  const removeRole = useMutation(api.users.removeRole);

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("EDITOR");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      await grantRole({ userId: userId.trim(), email: email.trim() || undefined, role });
      setUserId("");
      setEmail("");
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not grant the role.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onChangeRole(
    targetUserId: string,
    targetEmail: string | undefined,
    nextRole: Role,
  ) {
    setError(null);
    try {
      await grantRole({ userId: targetUserId, role: nextRole, email: targetEmail });
    } catch (changeError) {
      setError(
        changeError instanceof Error ? changeError.message : "Could not update the role.",
      );
    }
  }

  async function onRevoke(id: Id<"userRoles">) {
    if (!window.confirm("Revoke this user's CMS access?")) return;
    setError(null);
    try {
      await removeRole({ id });
    } catch (revokeError) {
      setError(
        revokeError instanceof Error ? revokeError.message : "Could not revoke access.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Roles"
        description="Control who can sign in to the content manager and what they can do."
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Panel title="Provisioned users" padded={false}>
        {users === undefined ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No CMS users yet"
            description="Grant a role to the signed-up account using the form below."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-start text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    User ID
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Email
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Role
                  </th>
                  <th className="px-6 py-3 text-end text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Access
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user._id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">
                      {user.userId}
                    </td>
                    <td className="px-6 py-4 text-slate-700">{user.email ?? "—"}</td>
                    <td className="px-6 py-4">
                      <Select
                        value={user.role}
                        onChange={(event) =>
                          void onChangeRole(
                            user.userId,
                            user.email,
                            event.target.value as Role,
                          )
                        }
                        className="max-w-[10rem]"
                      >
                        <option value="EDITOR">EDITOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </Select>
                    </td>
                    <td className="px-6 py-4 text-end">
                      <DangerButton onClick={() => void onRevoke(user._id)}>
                        <Trash className="size-4" strokeWidth={2} />
                        Revoke
                      </DangerButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title="Grant access"
        description="Give an existing account access to the content manager."
        actions={
          <span className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
            <KeyRound className="size-4" strokeWidth={2} />
          </span>
        }
      >
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="User ID">
            <TextInput
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              placeholder="k57abc…"
            />
          </Field>
          <Field label="Email" hint="Optional">
            <TextInput
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Role">
            <Select
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
            >
              <option value="EDITOR">EDITOR</option>
              <option value="ADMIN">ADMIN</option>
            </Select>
          </Field>
        </div>
        <div className="mt-5">
          <PrimaryButton onClick={onSubmit} disabled={busy || !userId.trim()}>
            {busy ? <Spinner /> : <UserPlus className="size-4" strokeWidth={2.5} />}
            {busy ? "Saving…" : "Grant role"}
          </PrimaryButton>
        </div>
      </Panel>
    </div>
  );
}
