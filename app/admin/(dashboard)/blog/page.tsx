"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Newspaper, Plus } from "lucide-react";
import {
  EmptyState,
  PageHeader,
  Panel,
  PrimaryLink,
  Skeleton,
  StatusBadge,
} from "@/components/admin/ui";

function formatDate(value?: number) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function AdminBlogListPage() {
  const posts = useQuery(api.blog.listAll);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blog Posts"
        description="Articles and updates published on the blog."
        actions={
          <PrimaryLink href="/admin/blog/new">
            <Plus className="size-4" strokeWidth={2.5} />
            New post
          </PrimaryLink>
        }
      />

      <Panel padded={false}>
        {posts === undefined ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            icon={Newspaper}
            title="No posts yet"
            description="Publish an article to show it on the blog."
            actions={
              <PrimaryLink href="/admin/blog/new">
                <Plus className="size-4" strokeWidth={2.5} />
                New post
              </PrimaryLink>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-start text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70">
                  {["Title", "Category", "Locale", "Published", "Status"].map(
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
                {posts.map((post) => (
                  <tr key={post._id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {post.title}
                    </td>
                    <td className="px-6 py-4 text-slate-500">{post.category || "—"}</td>
                    <td className="px-6 py-4 text-slate-500">{post.locale}</td>
                    <td className="px-6 py-4 text-slate-500">
                      {formatDate(post.publishedAt)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={post.status} />
                    </td>
                    <td className="px-6 py-4 text-end">
                      <Link
                        href={`/admin/blog/${post._id}`}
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
