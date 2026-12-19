"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Briefcase, Plus } from "lucide-react";
import {
  EmptyState,
  PageHeader,
  Panel,
  PrimaryLink,
  Skeleton,
  StatusBadge,
} from "@/components/admin/ui";

export default function AdminJobsListPage() {
  const jobs = useQuery(api.jobs.listAll);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Postings"
        description="Open roles shown on the public careers page."
        actions={
          <PrimaryLink href="/admin/jobs/new">
            <Plus className="size-4" strokeWidth={2.5} />
            New job posting
          </PrimaryLink>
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
                {jobs.map((job) => (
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
