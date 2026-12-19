"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, Leaf, Sparkles } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Alert, PrimaryButton, Spinner, TextInput } from "@/components/admin/ui";

type Mode = "sign-in" | "sign-up";

const HIGHLIGHTS = [
  "Manage pages, job postings and blog posts in one place",
  "Publish once and auto-translate across 11 languages",
  "Role-based access for your whole team",
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const name = email.split("@")[0] || "Editor";
    const result =
      mode === "sign-in"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name });

    if (result.error) {
      setError(result.error.message ?? "Authentication failed.");
      setBusy(false);
      return;
    }

    const redirect =
      new URLSearchParams(window.location.search).get("redirect") ?? "/admin";
    router.replace(redirect);
    router.refresh();
  }

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-terracotta-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-mango-400/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-10 size-80 rounded-full bg-terracotta-500/50 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur">
            <Leaf className="size-5" strokeWidth={2.25} />
          </span>
          <div>
            <p className="font-display text-lg font-bold leading-tight">AcresxManna</p>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/60">
              Content Manager
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80">
            <Sparkles className="size-3.5" strokeWidth={2.25} />
            One CMS, every language
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight">
            Publish once. Reach the whole world.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            The editorial home for your agro-processing brand — write in English and let
            the platform translate the rest.
          </p>
          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-white/85">
                <CircleCheck
                  className="mt-0.5 size-4 shrink-0 text-mango-400"
                  strokeWidth={2.25}
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          © {new Date().getFullYear()} AcresxManna. All rights reserved.
        </p>
      </section>

      {/* Form panel */}
      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-xl bg-terracotta-500 text-white">
              <Leaf className="size-5" strokeWidth={2.25} />
            </span>
            <div>
              <p className="font-display text-base font-bold leading-tight text-slate-900">
                AcresxManna
              </p>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Content Manager
              </p>
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {mode === "sign-in" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === "sign-in"
              ? "Sign in to manage pages, job postings and blog posts."
              : "Sign up, then ask an administrator to grant you a role."}
          </p>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-700"
              >
                Email
              </label>
              <TextInput
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-700"
              >
                Password
              </label>
              <TextInput
                id="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2"
              />
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            <PrimaryButton
              type="submit"
              disabled={busy}
              className="w-full py-3 text-base"
            >
              {busy && <Spinner />}
              {busy
                ? "Please wait…"
                : mode === "sign-in"
                  ? "Sign in"
                  : "Create account"}
            </PrimaryButton>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
              setError(null);
            }}
            className="mt-6 w-full text-center text-sm font-semibold text-terracotta-600 transition-colors hover:text-terracotta-700"
          >
            {mode === "sign-in"
              ? "First time here? Create an account"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </section>
    </main>
  );
}
