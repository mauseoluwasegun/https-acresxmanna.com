"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  Field,
  GhostButton,
  Panel,
  PrimaryButton,
  Select,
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
      <h1 className="font-display text-2xl font-bold text-slate-900">Users &amp; Roles</h1>

      {error && (
        <p role="alert" className="rounded-soft bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <Panel title="Provisioned users">
        {users === undefined ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : users.length === 0 ? (
          <p className="text-sm text-slate-500">
            No CMS users yet. Create the first administrator from the Convex dashboard.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2 text-start">User ID</th>
                  <th className="px-3 py-2 text-start">Email</th>
                  <th className="px-3 py-2 text-start">Role</th>
                  <th className="px-3 py-2 text-end">Access</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user._id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-3 font-mono text-xs text-slate-500">
                      {user.userId}
                    </td>
                    <td className="px-3 py-3 text-slate-700">{user.email ?? "—"}</td>
                    <td className="px-3 py-3">
                      <Select
                        value={user.role}
                        onChange={(event) =>
                          void onChangeRole(
                            user.userId,
                            user.email,
                            event.target.value as Role,
                          )
                        }
                      >
                        <option value="EDITOR">EDITOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </Select>
                    </td>
                    <td className="px-3 py-3 text-end">
                      <GhostButton onClick={() => void onRevoke(user._id)}>
                        Revoke
                      </GhostButton>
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
        description="Paste the Better Auth user ID (found under the betterAuth users table in the Convex dashboard) and assign a role."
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
        <div className="mt-4">
          <PrimaryButton onClick={onSubmit} disabled={busy || !userId.trim()}>
            {busy ? "Saving…" : "Grant role"}
          </PrimaryButton>
        </div>
      </Panel>
    </div>
  );
}
