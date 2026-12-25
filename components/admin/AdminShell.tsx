"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  ArrowUpRight,
  Briefcase,
  ChevronLeft,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Search,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export type CmsUser = {
  name?: string | null;
  email?: string | null;
  role: "ADMIN" | "EDITOR" | null;
};

const NAV_ITEMS: {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly: boolean;
}[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/pages", label: "Pages", icon: FileText, adminOnly: false },
  { href: "/admin/jobs", label: "Job Postings", icon: Briefcase, adminOnly: false },
  { href: "/admin/blog", label: "Blog Posts", icon: Newspaper, adminOnly: false },
  { href: "/admin/media", label: "Media", icon: ImageIcon, adminOnly: false },
  { href: "/admin/users", label: "Users & Roles", icon: Users, adminOnly: true },
];

function isActive(pathname: string | null, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return Boolean(pathname?.startsWith(href));
}

function initialsFor(user: CmsUser) {
  const label = user.name?.trim() || user.email || "User";
  return label
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const RESULT_ICONS = {
  Page: FileText,
  Job: Briefcase,
  Post: Newspaper,
} as const;

type SearchResult = {
  key: string;
  label: string;
  hint: string;
  href: string;
  kind: keyof typeof RESULT_ICONS;
};

function AdminSearch() {
  const router = useRouter();
  const pages = useQuery(api.pages.listAll);
  const jobs = useQuery(api.jobs.listAll);
  const posts = useQuery(api.blog.listAll);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loading = pages === undefined || jobs === undefined || posts === undefined;

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hit = (value?: string | null) => (value ?? "").toLowerCase().includes(q);
    const found: SearchResult[] = [];

    for (const page of pages ?? []) {
      if (hit(page.title) || hit(page.slug)) {
        found.push({
          key: `page-${page._id}`,
          label: page.title,
          hint: page.slug,
          href: `/admin/pages/${page._id}`,
          kind: "Page",
        });
      }
    }
    for (const job of jobs ?? []) {
      if (hit(job.title) || hit(job.department) || hit(job.location)) {
        found.push({
          key: `job-${job._id}`,
          label: job.title,
          hint: [job.department, job.location].filter(Boolean).join(" · "),
          href: `/admin/jobs/${job._id}`,
          kind: "Job",
        });
      }
    }
    for (const post of posts ?? []) {
      if (hit(post.title) || hit(post.category)) {
        found.push({
          key: `post-${post._id}`,
          label: post.title,
          hint: post.category ?? "",
          href: `/admin/blog/${post._id}`,
          kind: "Post",
        });
      }
    }

    return found.slice(0, 8);
  }, [query, pages, jobs, posts]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleShortcut);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  const hasQuery = query.trim().length > 0;
  const showResults = open && hasQuery;

  function selectResult(result: SearchResult) {
    setOpen(false);
    setQuery("");
    router.push(result.href);
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2 transition-colors focus-within:border-terracotta-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-terracotta-500/10">
        <Search className="size-4 shrink-0 text-slate-400" strokeWidth={2} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Search pages, jobs and posts…"
          aria-label="Search the content manager"
          className="w-full bg-transparent text-sm text-slate-700 outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      {showResults && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-soft-lg border border-slate-200 bg-white shadow-xl">
          {loading ? (
            <p className="px-4 py-3 text-sm text-slate-400">Searching…</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-400">
              No matches for “{query.trim()}”.
            </p>
          ) : (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {results.map((result) => {
                const ResultIcon = RESULT_ICONS[result.kind];
                return (
                  <li key={result.key}>
                    <button
                      type="button"
                      onClick={() => selectResult(result)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-slate-50"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <ResultIcon className="size-4" strokeWidth={2} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">
                          {result.label}
                        </span>
                        <span className="block truncate text-xs text-slate-400">
                          {result.kind}
                          {result.hint ? ` · ${result.hint}` : ""}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-slate-300"
                        strokeWidth={2}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function SidebarBody({
  user,
  pathname,
  collapsed = false,
  onNavigate,
}: {
  user: CmsUser;
  pathname: string | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div
        className={cn(
          "flex items-center px-5 py-5",
          collapsed && "justify-center px-0",
        )}
      >
        <img
          src={
            collapsed
              ? "/brand/acres-manna-symbol.svg"
              : "/brand/acres-manna-logo-horizontal.svg"
          }
          alt="AcresxManna"
          className={cn(
            "w-auto object-contain",
            collapsed ? "h-9" : "h-9 max-w-[168px]",
          )}
        />
      </div>

      <nav className={cn("flex-1 space-y-1", collapsed ? "px-2" : "px-3")}>
        {!collapsed && (
          <p className="px-3 pb-1 pt-2 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Manage
          </p>
        )}
        {NAV_ITEMS.filter((item) => !item.adminOnly || user.role === "ADMIN").map(
          (item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-soft px-3 py-2.5 text-sm font-semibold transition-colors",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-terracotta-500/10 text-terracotta-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                <Icon
                  className={cn(
                    "size-[1.15rem] shrink-0",
                    active ? "text-terracotta-600" : "text-slate-400",
                  )}
                  strokeWidth={2}
                />
                {!collapsed && item.label}
              </Link>
            );
          },
        )}
      </nav>

      <div className={cn("border-t border-slate-100", collapsed ? "p-2" : "p-4")}>
        <Link
          href="/"
          onClick={onNavigate}
          title={collapsed ? "View live site" : undefined}
          className={cn(
            "flex items-center gap-2 rounded-soft px-2 py-2 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900",
            collapsed && "justify-center px-0",
          )}
        >
          <ExternalLink className="size-4 text-slate-400" strokeWidth={2} />
          {!collapsed && "View live site"}
        </Link>

        <div
          className={cn(
            "mt-3 flex items-center gap-3 rounded-soft",
            collapsed ? "justify-center bg-transparent p-0" : "bg-slate-50 p-3",
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-terracotta-500 text-xs font-bold text-white">
            {initialsFor(user)}
          </span>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user.name ?? "Signed in"}
                </p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
              <RoleBadge role={user.role} />
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function RoleBadge({ role }: { role: CmsUser["role"] }) {
  if (role === "ADMIN") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-terracotta-500/10 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-terracotta-700">
        <ShieldCheck className="size-3" strokeWidth={2.5} />
        Admin
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-slate-200/70 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-slate-500">
      {role ?? "No role"}
    </span>
  );
}

export function AdminShell({
  user,
  children,
}: {
  user: CmsUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  async function signOut() {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  const current =
    NAV_ITEMS.find((item) => isActive(pathname, item.href))?.label ?? "Content Manager";

  return (
    <div
      className={cn(
        "min-h-screen bg-slate-50 lg:grid",
        collapsed
          ? "lg:grid-cols-[4.75rem_minmax(0,1fr)]"
          : "lg:grid-cols-[17.5rem_minmax(0,1fr)]",
      )}
    >
      {/* Desktop sidebar */}
      <aside className="relative sticky top-0 hidden h-screen flex-col border-e border-slate-200 bg-white lg:flex">
        <SidebarBody user={user} pathname={pathname} collapsed={collapsed} />
        <div
          className={cn(
            "border-t border-slate-100",
            collapsed ? "px-2 pb-2" : "px-4 pb-4",
          )}
        >
          <SignOutButton onSignOut={signOut} collapsed={collapsed} />
        </div>
        <button
          type="button"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((value) => !value)}
          className="absolute -end-3 top-6 z-20 hidden size-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:text-terracotta-600 lg:flex"
        >
          <ChevronLeft
            className={cn(
              "size-4 transition-transform duration-300",
              collapsed && "rotate-180",
            )}
            strokeWidth={2.5}
          />
        </button>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col bg-white shadow-2xl">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute end-3 top-4 rounded-soft p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="size-5" strokeWidth={2} />
            </button>
            <SidebarBody
              user={user}
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
            />
            <div className="border-t border-slate-100 px-4 pb-4">
              <SignOutButton onSignOut={signOut} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-soft p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="size-5" strokeWidth={2} />
            </button>
            <span className="font-display text-base font-bold text-slate-900 lg:text-lg">
              {current}
            </span>
          </div>
          <div className="hidden min-w-0 flex-1 justify-center md:flex">
            <AdminSearch />
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-3">
            <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 sm:inline">
              {user.email}
            </span>
            <RoleBadge role={user.role} />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

function SignOutButton({
  onSignOut,
  collapsed = false,
}: {
  onSignOut: () => void;
  collapsed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSignOut}
      title={collapsed ? "Sign out" : undefined}
      className={cn(
        "flex w-full items-center gap-2 rounded-soft px-2 py-2 text-sm font-semibold text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600",
        collapsed && "justify-center px-0",
      )}
    >
      <LogOut className="size-4" strokeWidth={2} />
      {!collapsed && "Sign out"}
    </button>
  );
}
