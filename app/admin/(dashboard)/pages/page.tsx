"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { FileText, Plus } from "lucide-react";
import {
  EmptyState,
  PageHeader,
  Panel,
  PrimaryLink,
  Skeleton,
  StatusBadge,
} from "@/components/admin/ui";

export default function AdminPagesListPage() {
  const pages = useQuery(api.pages.listAll);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pages"
        description="Static content pages rendered on the public site."
        actions={
          <PrimaryLink href="/admin/pages/new">
            <Plus className="size-4" strokeWidth={2.5} />
            New page
          </PrimaryLink>
        }
      />

      <Panel padded={false}>
        {pages === undefined ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : pages.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No pages yet"
            description="Create your first page to start building out the site."
            actions={
              <PrimaryLink href="/admin/pages/new">
                <Plus className="size-4" strokeWidth={2.5} />
                New page
              </PrimaryLink>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-start text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Title
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Slug
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Locale
                  </th>
                  <th className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Status
                  </th>
                  <th className="px-6 py-3 text-end text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Edit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.map((page) => (
                  <tr key={page._id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {page.title}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">
                      {page.slug}
                    </td>
                    <td className="px-6 py-4 text-slate-500">{page.locale}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={page.status} />
                    </td>
                    <td className="px-6 py-4 text-end">
                      <Link
                        href={`/admin/pages/${page._id}`}
                        className="font-semibold text-terracotta-600 hover:text-terracotta-700"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
