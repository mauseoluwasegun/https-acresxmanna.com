"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Panel, StatusBadge } from "@/components/admin/ui";

function formatDate(value?: number) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function AdminBlogListPage() {
  const posts = useQuery(api.blog.listAll);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-slate-900">Blog Posts</h1>
        <Link
          href="/admin/blog/new"
          className="rounded-soft bg-terracotta-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-terracotta-600"
        >
          New post
        </Link>
      </div>

      <Panel title="All posts">
        {posts === undefined ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : posts.length === 0 ? (
          <p className="text-sm text-slate-500">
            No posts yet. Publish an article to show it on the blog.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2 text-start">Title</th>
                  <th className="px-3 py-2 text-start">Category</th>
                  <th className="px-3 py-2 text-start">Locale</th>
                  <th className="px-3 py-2 text-start">Published</th>
                  <th className="px-3 py-2 text-start">Status</th>
                  <th className="px-3 py-2 text-end">Edit</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post._id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {post.title}
                    </td>
                    <td className="px-3 py-3 text-slate-500">{post.category || "—"}</td>
                    <td className="px-3 py-3 text-slate-500">{post.locale}</td>
                    <td className="px-3 py-3 text-slate-500">
                      {formatDate(post.publishedAt)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={post.status} />
                    </td>
                    <td className="px-3 py-3 text-end">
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
