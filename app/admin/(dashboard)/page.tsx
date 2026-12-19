"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Panel } from "@/components/admin/ui";

export default function AdminOverviewPage() {
  const pages = useQuery(api.pages.listAll);
  const jobs = useQuery(api.jobs.listAll);
  const posts = useQuery(api.blog.listAll);

  const sections = [
    {
      title: "Pages",
      href: "/admin/pages",
      newHref: "/admin/pages/new",
      records: pages,
    },
    {
      title: "Job Postings",
      href: "/admin/jobs",
      newHref: "/admin/jobs/new",
      records: jobs,
    },
    {
      title: "Blog Posts",
      href: "/admin/blog",
      newHref: "/admin/blog/new",
      records: posts,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage the pages, open roles and blog posts published on the site.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {sections.map((section) => {
          const total = section.records?.length;
          const published = section.records?.filter(
            (record) => record.status === "PUBLISHED",
          ).length;

          return (
            <Panel
              key={section.title}
              title={section.title}
              actions={
                <Link
                  href={section.newHref}
                  className="text-sm font-bold text-terracotta-600 hover:text-terracotta-700"
                >
                  + New
                </Link>
              }
            >
              <p className="font-display text-4xl font-bold text-slate-900">
                {total ?? "—"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {published === undefined
                  ? "Loading…"
                  : `${published} published · ${total ?? 0} total`}
              </p>
              <Link
                href={section.href}
                className="mt-4 inline-block text-sm font-semibold text-slate-600 hover:text-slate-900"
              >
                View all →
              </Link>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
