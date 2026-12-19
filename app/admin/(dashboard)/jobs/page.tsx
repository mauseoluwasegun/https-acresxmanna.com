"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Panel, StatusBadge } from "@/components/admin/ui";

export default function AdminJobsListPage() {
  const jobs = useQuery(api.jobs.listAll);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-slate-900">Job Postings</h1>
        <Link
          href="/admin/jobs/new"
          className="rounded-soft bg-terracotta-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-terracotta-600"
        >
          New job posting
        </Link>
      </div>

      <Panel title="All postings">
        {jobs === undefined ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : jobs.length === 0 ? (
          <p className="text-sm text-slate-500">
            No job postings yet. Publish a role to list it on the careers page.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2 text-start">Title</th>
                  <th className="px-3 py-2 text-start">Department</th>
                  <th className="px-3 py-2 text-start">Location</th>
                  <th className="px-3 py-2 text-start">Locale</th>
                  <th className="px-3 py-2 text-start">Status</th>
                  <th className="px-3 py-2 text-end">Edit</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job._id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-3 font-semibold text-slate-900">{job.title}</td>
                    <td className="px-3 py-3 text-slate-500">{job.department}</td>
                    <td className="px-3 py-3 text-slate-500">{job.location}</td>
                    <td className="px-3 py-3 text-slate-500">{job.locale}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-3 py-3 text-end">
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
