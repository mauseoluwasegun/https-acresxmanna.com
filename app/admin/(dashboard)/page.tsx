"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  ArrowUpRight,
  Briefcase,
  FileText,
  Newspaper,
  Plus,
} from "lucide-react";
import { PageHeader, Panel, PrimaryLink, Skeleton } from "@/components/admin/ui";

type Countable = {
  _id: string;
  translationGroup?: string;
  locale: string;
  status: string;
};

/**
 * Count unique postings rather than locale rows: machine-translated locales
 * share a `translationGroup` with their source and must not inflate the totals.
 */
function countUnique(records: Countable[] | undefined) {
  if (!records) return { total: undefined, published: undefined };

  const groups = new Map<string, Countable[]>();
  for (const record of records) {
    const key = record.translationGroup ?? record._id;
    const list = groups.get(key);
    if (list) list.push(record);
    else groups.set(key, [record]);
  }

  let published = 0;
  for (const list of groups.values()) {
    const source = list.find((record) => record.locale === "en") ?? list[0];
    if (source?.status === "PUBLISHED") published += 1;
  }

  return { total: groups.size, published };
}

export default function AdminOverviewPage() {
  const pages = useQuery(api.pages.listAll);
  const jobs = useQuery(api.jobs.listAll);
  const posts = useQuery(api.blog.listAll);

  const sections = [
    {
      title: "Pages",
      href: "/admin/pages",
      newHref: "/admin/pages/new",
      icon: FileText,
      records: pages,
    },
    {
      title: "Job Postings",
      href: "/admin/jobs",
      newHref: "/admin/jobs/new",
      icon: Briefcase,
      records: jobs,
    },
    {
      title: "Blog Posts",
      href: "/admin/blog",
      newHref: "/admin/blog/new",
      icon: Newspaper,
      records: posts,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Manage the pages, open roles and blog posts published on the site."
        actions={
          <PrimaryLink href="/admin/blog/new">
            <Plus className="size-4" strokeWidth={2.5} />
            New post
          </PrimaryLink>
        }
      />

      <div className="grid gap-5 sm:grid-cols-3">
        {sections.map((section) => {
          const Icon = section.icon;
          const { total, published } = countUnique(section.records);

          return (
            <Link
              key={section.title}
              href={section.href}
              className="group rounded-soft-lg border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <div className="flex items-start justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-terracotta-500/10 text-terracotta-600">
                  <Icon className="size-5" strokeWidth={2} />
                </span>
                <ArrowUpRight
                  className="size-4 text-slate-300 transition group-hover:text-terracotta-500"
                  strokeWidth={2}
                />
              </div>

              <p className="mt-5 text-sm font-semibold text-slate-500">
                {section.title}
              </p>

              {total === undefined ? (
                <Skeleton className="mt-2 h-8 w-16" />
              ) : (
                <p className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
                  {total}
                </p>
              )}

              <p className="mt-1 text-xs text-slate-400">
                {published === undefined
                  ? "Loading…"
                  : `${published} published · ${total ?? 0} total`}
              </p>
            </Link>
          );
        })}
      </div>

      <Panel title="Quick actions">
        <div className="grid gap-3 sm:grid-cols-3">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <Link
                key={section.newHref}
                href={section.newHref}
                className="flex items-center gap-3 rounded-soft border border-slate-200 px-4 py-3 transition hover:border-terracotta-500/40 hover:bg-terracotta-500/5"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <Icon className="size-4" strokeWidth={2} />
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  New {section.title.toLowerCase().replace(" postings", " posting")}
                </span>
              </Link>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
