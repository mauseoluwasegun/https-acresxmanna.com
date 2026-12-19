"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { MailQuestionMark } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { AdminShell } from "@/components/admin/AdminShell";
import { GhostButton, Spinner } from "@/components/admin/ui";

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-sm font-medium text-slate-500">
      <Spinner className="size-5 text-terracotta-500" />
      {label}
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const me = useQuery(api.users.me, session ? {} : "skip");

  useEffect(() => {
    if (!isPending && !session) router.replace("/admin/login");
  }, [isPending, session, router]);

  if (isPending || !session) {
    return <LoadingState label="Checking your session…" />;
  }

  if (me === undefined) {
    return <LoadingState label="Loading your account…" />;
  }

  if (!me || !me.role) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-16">
        <div className="w-full max-w-lg rounded-soft-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <MailQuestionMark className="size-6" strokeWidth={1.75} />
          </span>
          <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-slate-900">
            Account awaiting access
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            You are signed in as{" "}
            <strong className="font-semibold text-slate-700">
              {me?.email ?? session.user?.email}
            </strong>
            , but no CMS role has been granted yet. Ask an administrator to add you as
            an EDITOR or ADMIN.
          </p>
          <div className="mt-7 flex justify-center">
            <GhostButton
              onClick={async () => {
                await authClient.signOut();
                router.replace("/admin/login");
              }}
            >
              Sign out
            </GhostButton>
          </div>
        </div>
      </div>
    );
  }

  return <AdminShell user={me}>{children}</AdminShell>;
}
