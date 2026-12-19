"use client";

import { useState, type ChangeEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

/**
 * Uploads a file to Convex storage and reports the resulting storage id.
 * `generateUploadUrl` + `save` are both role-checked on the server.
 */
export function MediaUpload({
  storageId,
  onUploaded,
  label = "Upload image",
}: {
  storageId?: Id<"_storage">;
  onUploaded: (storageId: Id<"_storage">, filename: string) => void;
  label?: string;
}) {
  const generateUploadUrl = useMutation(api.media.generateUploadUrl);
  const saveAsset = useMutation(api.media.save);
  const url = useQuery(
    api.media.getUrl,
    storageId ? { storageId } : "skip",
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setError(null);

    try {
      const uploadUrl = await generateUploadUrl();
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!response.ok) throw new Error("Upload failed");

      const { storageId: uploadedId } = (await response.json()) as {
        storageId: Id<"_storage">;
      };
      await saveAsset({
        storageId: uploadedId,
        filename: file.name,
        contentType: file.type,
      });
      onUploaded(uploadedId, file.name);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          className="h-32 w-auto rounded-soft border border-slate-200 object-cover"
        />
      )}
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-soft border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
        {busy ? "Uploading…" : label}
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={onFile}
          className="hidden"
        />
      </label>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
