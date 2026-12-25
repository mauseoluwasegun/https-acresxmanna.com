"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import {
  Check,
  Circle,
  CircleCheck,
  Clock,
  Copy,
  LogOut,
  MailQuestionMark,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { AdminShell } from "@/components/admin/AdminShell";
import { GhostButton, Spinner } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-sm font-medium text-slate-500">
      <Spinner className="size-5 text-terracotta-500" />
      {label}
    </div>
  );
}

const ACCESS_STEPS: {
  icon: LucideIcon;
  title: string;
  hint: string;
  tone: "done" | "active" | "todo";
}[] = [
  {
    icon: CircleCheck,
    title: "Signed in",
    hint: "You're authenticated with your email account.",
    tone: "done",
  },
  {
    icon: Clock,
    title: "Awaiting a role",
    hint: "An administrator grants you Editor or Admin access.",
    tone: "active",
  },
  {
    icon: Circle,
    title: "Start publishing",
    hint: "Manage pages, job openings and blog posts.",
    tone: "todo",
  },
];

const STEP_TONES = {
  done: {
    badge: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    title: "text-slate-900",
    hint: "text-slate-400",
  },
  active: {
    badge: "bg-amber-50 text-amber-600 ring-amber-200",
    title: "text-slate-900",
    hint: "text-slate-500",
  },
  todo: {
    badge: "bg-slate-50 text-slate-300 ring-slate-200",
    title: "text-slate-400",
    hint: "text-slate-400",
  },
} as const;

/** Shown to signed-in users who do not have a CMS role yet. */
function AwaitingAccess({ email }: { email: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access may be blocked; the address is still readable above.
    }
  }

  async function handleSignOut() {
    setBusy(true);
    await authClient.signOut();
    router.replace("/admin/login");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-white via-slate-50 to-terracotta-500/5 px-4 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 size-80 animate-blob-drift rounded-full bg-terracotta-500/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -right-20 size-96 animate-blob-drift rounded-full bg-mango-400/15 blur-3xl"
      />

      <div className="relative w-full max-w-lg">
        <div className="overflow-hidden rounded-soft-xl border border-white/70 bg-white/80 shadow-card backdrop-blur-xl">
          <div className="relative flex items-center justify-between gap-3 bg-gradient-to-r from-terracotta-600 to-terracotta-500 px-6 py-4">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 size-28 rounded-full bg-mango-400/25 blur-2xl"
            />
            <img
              src="/brand/acres-manna-logo-horizontal-white.svg"
              alt="AcresxManna"
              className="relative h-6 w-auto"
            />
            <span className="relative rounded-full bg-white/15 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-white/85 backdrop-blur">
              Content Manager
            </span>
          </div>

          <div className="px-7 py-9 text-center">
            <span className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-amber-50 text-amber-500 ring-1 ring-amber-100">
              <span
                aria-hidden
                className="absolute inset-0 animate-pulse-slow rounded-full bg-amber-400/20"
              />
              <MailQuestionMark className="relative size-7" strokeWidth={1.75} />
            </span>

            <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-slate-900">
              Account awaiting access
            </h1>
            <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-slate-500">
              You&apos;re signed in, but no CMS role has been granted yet. An
              administrator needs to add you as an{" "}
              <strong className="font-semibold text-slate-700">Editor</strong> or{" "}
              <strong className="font-semibold text-slate-700">Admin</strong>.
            </p>

            <div className="mt-6 flex justify-center">
              <span className="flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-slate-50 py-1 ps-4 pe-1">
                <span className="truncate font-mono text-xs text-slate-600">
                  {email}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy email address"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white hover:text-terracotta-600"
                >
                  {copied ? (
                    <Check className="size-3.5 text-emerald-600" strokeWidth={2.5} />
                  ) : (
                    <Copy className="size-3.5" strokeWidth={2.25} />
                  )}
                </button>
              </span>
            </div>

            <ol className="mt-7 space-y-2.5 text-start">
              {ACCESS_STEPS.map((step) => {
                const tone = STEP_TONES[step.tone];
                const Icon = step.icon;
                return (
                  <li
                    key={step.title}
                    className="flex items-center gap-3.5 rounded-soft border border-slate-100 bg-white/70 px-4 py-3 shadow-sm"
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full ring-1",
                        tone.badge,
                      )}
                    >
                      <Icon className="size-4" strokeWidth={2.25} />
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-sm font-semibold", tone.title)}>
                        {step.title}
                      </span>
                      <span className={cn("block text-xs", tone.hint)}>{step.hint}</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            <p className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-slate-400">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/70" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              This page updates automatically once your role is granted.
            </p>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 px-7 py-5">
            <GhostButton onClick={handleSignOut} disabled={busy} className="w-full py-3">
              {busy ? <Spinner /> : <LogOut className="size-4" strokeWidth={2.25} />}
              {busy ? "Signing out…" : "Sign out"}
            </GhostButton>
          </div>
        </div>
      </div>
    </main>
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
    return <AwaitingAccess email={me?.email ?? session.user?.email ?? ""} />;
  }

  return <AdminShell user={me}>{children}</AdminShell>;
}
