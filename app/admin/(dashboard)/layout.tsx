"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { AdminShell } from "@/components/admin/AdminShell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const me = useQuery(api.users.me, session ? {} : "skip");

  useEffect(() => {
    if (!isPending && !session) router.replace("/admin/login");
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <p className="p-10 text-sm text-slate-500">Checking your session…</p>
    );
  }

  if (me === undefined) {
    return <p className="p-10 text-sm text-slate-500">Loading your account…</p>;
  }

  if (!me || !me.role) {
    return (
      <div className="mx-auto max-w-lg p-10">
        <h1 className="font-display text-xl font-bold text-slate-900">
          Account awaiting access
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          You are signed in as <strong>{me?.email ?? session.user?.email}</strong>,
          but no CMS role has been granted yet. Ask an administrator to add you as
          an EDITOR or ADMIN.
        </p>
        <button
          type="button"
          onClick={async () => {
            await authClient.signOut();
            router.replace("/admin/login");
          }}
          className="mt-6 rounded-soft border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          Sign out
        </button>
      </div>
    );
  }

  return <AdminShell user={me}>{children}</AdminShell>;
}
