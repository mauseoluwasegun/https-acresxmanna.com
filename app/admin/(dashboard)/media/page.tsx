"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Check, Copy, Image as ImageIcon } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { EmptyState, PageHeader, Panel, Skeleton } from "@/components/admin/ui";

type Asset = {
  _id: Id<"mediaAssets">;
  filename: string;
  contentType?: string;
  url: string | null;
};

function AssetCard({ asset }: { asset: Asset }) {
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    if (!asset.url) return;
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked; the preview still links to the file.
    }
  }

  return (
    <div className="overflow-hidden rounded-soft-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex h-40 items-center justify-center bg-slate-100">
        {asset.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={asset.url}
            alt={asset.filename}
            className="h-full w-full object-cover"
          />
        ) : (
          <ImageIcon className="size-8 text-slate-300" strokeWidth={1.5} />
        )}
      </div>
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">
            {asset.filename}
          </p>
          <p className="truncate text-xs text-slate-400">
            {asset.contentType ?? "Unknown type"}
          </p>
        </div>
        <button
          type="button"
          onClick={copyUrl}
          disabled={!asset.url}
          title="Copy file URL"
          aria-label={`Copy URL for ${asset.filename}`}
          className="flex size-8 shrink-0 items-center justify-center rounded-soft text-slate-400 transition-colors hover:bg-slate-100 hover:text-terracotta-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copied ? (
            <Check className="size-4 text-emerald-600" strokeWidth={2.5} />
          ) : (
            <Copy className="size-4" strokeWidth={2} />
          )}
        </button>
      </div>
    </div>
  );
}

export default function AdminMediaPage() {
  const assets = useQuery(api.media.list);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media"
        description="Images uploaded to the CMS, ready to reuse across pages, jobs and posts."
      />

      <Panel
        title="Upload"
        description="JPEG, PNG, WebP, AVIF or GIF. Uploads are stored on your Convex deployment."
      >
        <MediaUpload onUploaded={() => {}} />
      </Panel>

      {assets === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-56 w-full rounded-soft-lg" />
          ))}
        </div>
      ) : assets.length === 0 ? (
        <Panel>
          <EmptyState
            icon={ImageIcon}
            title="No media yet"
            description="Upload an image above to start building your library."
          />
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <AssetCard key={asset._id} asset={asset} />
          ))}
        </div>
      )}
    </div>
  );
}
