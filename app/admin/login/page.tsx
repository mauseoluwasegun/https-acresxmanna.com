"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, Sparkles } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { LoginBackdrop } from "@/components/admin/LoginBackdrop";
import { Alert, Spinner, TextInput } from "@/components/admin/ui";

type Mode = "sign-in" | "sign-up";

const HIGHLIGHTS = [
  "Manage pages, job postings and blog posts in one place",
  "Publish once and auto-translate across 11 languages",
  "Role-based access for your whole team",
];

const submitClass =
  "inline-flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(120deg,#574a99_0%,#6d5cb4_100%)] px-6 py-3.5 text-base font-semibold text-white shadow-[0_18px_40px_-16px_rgba(89,75,154,0.9)] transition-[transform,box-shadow,opacity] duration-200 ease-spring-soft hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-14px_rgba(89,75,154,0.95)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-700/30 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0";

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

    // Only follow same-origin paths so a crafted `?redirect=` cannot bounce
    // the editor to an external site after signing in.
    const requested = new URLSearchParams(window.location.search).get("redirect");
    const redirect =
      requested && requested.startsWith("/") && !requested.startsWith("//")
        ? requested
        : "/admin";
    router.replace(redirect);
    router.refresh();
  }

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(150deg,#3a3070_0%,#574a9a_45%,#8579bd_100%)]"
        />
        <div
          aria-hidden
          className="absolute -right-20 -top-24 size-80 rounded-full bg-mango-400/20 blur-3xl"
        />
        <LoginBackdrop />

        <div className="relative z-10 flex items-center gap-3 p-12">
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/12 ring-1 ring-inset ring-white/20 backdrop-blur">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/acres-manna-symbol-white.svg"
              alt=""
              aria-hidden="true"
              width={26}
              height={28}
              className="h-7 w-auto"
            />
          </span>
          <div>
            <p className="font-display text-lg font-bold leading-tight">
              AcresxManna
            </p>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/60">
              Content Manager
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-md px-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/85 ring-1 ring-inset ring-white/15">
            <Sparkles className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
            One CMS, every language
          </span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-balance">
            Publish once. Reach the whole world.
          </h1>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-white/75">
            The editorial home for your agro-processing brand — write in English and let
            the platform translate the rest.
          </p>
          <ul className="mt-9 space-y-3.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-white/85">
                <CircleCheck
                  className="mt-0.5 size-4 shrink-0 text-mango-400"
                  strokeWidth={2.25}
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 p-12 text-xs text-white/50">
          © {new Date().getFullYear()} AcresxManna. All rights reserved.
        </p>
      </section>

      {/* Form panel */}
      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-9 flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-purple-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/acres-manna-symbol-white.svg"
                alt=""
                aria-hidden="true"
                width={22}
                height={24}
                className="h-6 w-auto"
              />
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

          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {mode === "sign-in" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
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
                name="email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                placeholder="you@company.com"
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
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                placeholder={mode === "sign-in" ? undefined : "At least 8 characters"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2"
              />
            </div>

            {error && <Alert tone="error">{error}</Alert>}

            <button type="submit" disabled={busy} className={submitClass}>
              {busy && <Spinner />}
              {busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {mode === "sign-in" ? "First time here? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "sign-in" ? "sign-up" : "sign-in");
                setError(null);
              }}
              className="font-semibold text-purple-700 underline-offset-4 transition-colors hover:text-purple-700/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-700/40 focus-visible:ring-offset-2 rounded-sm"
            >
              {mode === "sign-in" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
