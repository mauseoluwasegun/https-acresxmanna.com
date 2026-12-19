"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export type CmsUser = {
  name?: string | null;
  email?: string | null;
  role: "ADMIN" | "EDITOR" | null;
};

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", adminOnly: false },
  { href: "/admin/pages", label: "Pages", adminOnly: false },
  { href: "/admin/jobs", label: "Job Postings", adminOnly: false },
  { href: "/admin/blog", label: "Blog Posts", adminOnly: false },
  { href: "/admin/users", label: "Users & Roles", adminOnly: true },
];

export function AdminShell({
  user,
  children,
}: {
  user: CmsUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="lg:w-64 lg:shrink-0 border-b border-slate-200 bg-white lg:border-b-0 lg:border-e">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:block">
          <div>
            <p className="font-display text-lg font-bold text-slate-900">AcresxManna</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Content Manager
            </p>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-bold",
              user.role === "ADMIN"
                ? "bg-terracotta-500/10 text-terracotta-600"
                : "bg-slate-100 text-slate-600",
            )}
          >
            {user.role}
          </span>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-6">
          {NAV_ITEMS.filter((item) => !item.adminOnly || user.role === "ADMIN").map(
            (item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname?.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap rounded-soft px-3 py-2 text-sm font-semibold transition-colors",
                    active
                      ? "bg-terracotta-500 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  {item.label}
                </Link>
              );
            },
          )}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3">
          <Link
            href="/"
            className="text-sm font-semibold text-slate-500 hover:text-slate-900"
          >
            ← Back to site
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-500 sm:inline">
              {user.name ?? user.email}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="rounded-soft border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="flex-1 px-5 py-6">{children}</main>
      </div>
    </div>
  );
}
