"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Briefcase, Eye, EyeOff, Plus } from "lucide-react";
import {
  EmptyState,
  GhostButton,
  PageHeader,
  Panel,
  PrimaryLink,
  Skeleton,
  StatusBadge,
} from "@/components/admin/ui";

export default function AdminJobsListPage() {
  const jobs = useQuery(api.jobs.listAll);
  const [showTranslations, setShowTranslations] = useState(false);

  // Collapse each translation group to its English source row. The machine
  // translated locales stay hidden until an admin reveals them.
  const visibleJobs = useMemo(() => {
    if (!jobs) return [];
    if (showTranslations) return jobs;

    const groups = new Map<string, NonNullable<typeof jobs>>();
    for (const job of jobs) {
      const key = job.translationGroup ?? job.slug;
      const list = groups.get(key);
      if (list) list.push(job);
      else groups.set(key, [job]);
    }

    const rows: NonNullable<typeof jobs> = [];
    for (const list of groups.values()) {
      const source = list.find((job) => job.locale === "en") ?? list[0];
      if (source) rows.push(source);
    }
    return rows;
  }, [jobs, showTranslations]);

  const hiddenCount = jobs ? jobs.length - visibleJobs.length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Postings"
        description="Open roles shown on the public careers page."
        actions={
          <>
            <GhostButton
              onClick={() => setShowTranslations((value) => !value)}
              aria-pressed={showTranslations}
            >
              {showTranslations ? (
                <EyeOff className="size-4" strokeWidth={2.25} />
              ) : (
                <Eye className="size-4" strokeWidth={2.25} />
              )}
              {showTranslations
                ? "Hide translations"
                : hiddenCount > 0
                  ? `Show translations (${hiddenCount})`
                  : "Show translations"}
            </GhostButton>
            <PrimaryLink href="/admin/jobs/new">
              <Plus className="size-4" strokeWidth={2.5} />
              New job posting
            </PrimaryLink>
          </>
        }
      />

      <Panel padded={false}>
        {jobs === undefined ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No job postings yet"
            description="Publish a role to list it on the careers page."
            actions={
              <PrimaryLink href="/admin/jobs/new">
                <Plus className="size-4" strokeWidth={2.5} />
                New job posting
              </PrimaryLink>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-start text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  {["Title", "Department", "Location", "Locale", "Status"].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="px-6 py-3 text-start text-xs font-semibold uppercase tracking-wider text-slate-400"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                  <th className="px-6 py-3 text-end text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Edit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleJobs.map((job) => (
                  <tr key={job._id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {job.title}
                    </td>
                    <td className="px-6 py-4 text-slate-500">{job.department}</td>
                    <td className="px-6 py-4 text-slate-500">{job.location}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-2 text-slate-500">
                        {job.locale}
                        {job.translatedBy === "MACHINE" && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-slate-500">
                            auto
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-6 py-4 text-end">
                      <Link
                        href={`/admin/jobs/${job._id}`}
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
