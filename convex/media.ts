import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireEditor } from "./lib/authz";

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
    contentType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireEditor(ctx);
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

/** Admin: list uploaded files. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireEditor(ctx);
    return await ctx.db.query("mediaAssets").take(200);
  },
});
