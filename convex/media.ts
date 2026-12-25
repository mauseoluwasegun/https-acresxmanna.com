import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireEditor } from "./lib/authz";

/**
 * Uploaded files are served back from the deployment's own domain, so an HTML
 * or SVG file would be a stored-XSS payload on that origin. Only raster image
 * formats are accepted; SVG is excluded precisely because it can carry script.
 */
const ALLOWED_CONTENT_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];

const MAX_FILENAME_LENGTH = 200;

/** Admin: a one-shot URL the browser PUTs a file to. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireEditor(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Admin: record an uploaded file so it can be listed and reused. */
export const save = mutation({
  args: {
    storageId: v.id("_storage"),
    filename: v.string(),
    contentType: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireEditor(ctx);

    if (!ALLOWED_CONTENT_TYPES.includes(args.contentType)) {
      throw new Error(
        "Unsupported file type. Please upload a JPEG, PNG, WebP, AVIF or GIF.",
      );
    }

    if (args.filename.length > MAX_FILENAME_LENGTH) {
      throw new Error(
        `Filename is too long (max ${MAX_FILENAME_LENGTH} characters).`,
      );
    }

    return await ctx.db.insert("mediaAssets", {
      ...args,
      uploadedBy: user._id,
    });
  },
});

/** Public: resolve a storage id to a served URL (null if the file is gone). */
export const getUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => await ctx.storage.getUrl(storageId),
});

/** Admin: list uploaded files, newest first, with their served URLs. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireEditor(ctx);
    const assets = await ctx.db.query("mediaAssets").order("desc").take(200);
    return await Promise.all(
      assets.map(async (asset) => ({
        ...asset,
        url: await ctx.storage.getUrl(asset.storageId),
      })),
    );
  },
});
