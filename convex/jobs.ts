import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { localeValidator, statusValidator } from "./schema";
import { requireEditor } from "./lib/authz";

const jobFields = {
  slug: v.string(),
  locale: localeValidator,
  title: v.string(),
  department: v.string(),
  location: v.string(),
  employmentType: v.string(),
  description: v.string(),
  status: statusValidator,
};

/** Public: open roles for one locale. */
export const listPublished = query({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) =>
    await ctx.db
      .query("jobPostings")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", locale).eq("status", "PUBLISHED"),
      )
      .take(200),
});

/** Public: a single open role. Drafts are never returned. */
export const getPublished = query({
  args: { slug: v.string(), locale: localeValidator },
  handler: async (ctx, { slug, locale }) => {
    const doc = await ctx.db
      .query("jobPostings")
      .withIndex("by_slug_locale", (q) =>
        q.eq("slug", slug).eq("locale", locale),
      )
      .unique();
    return doc && doc.status === "PUBLISHED" ? doc : null;
  },
});

/** Admin: every posting, drafts included. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireEditor(ctx);
    return await ctx.db.query("jobPostings").take(500);
  },
});

export const get = query({
  args: { id: v.id("jobPostings") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    return await ctx.db.get("jobPostings", id);
  },
});

export const create = mutation({
  args: jobFields,
  handler: async (ctx, args) => {
    const { user } = await requireEditor(ctx);
    return await ctx.db.insert("jobPostings", { ...args, updatedBy: user._id });
  },
});

export const update = mutation({
  args: { id: v.id("jobPostings"), ...jobFields },
  handler: async (ctx, { id, ...fields }) => {
    const { user } = await requireEditor(ctx);
    await ctx.db.patch("jobPostings", id, { ...fields, updatedBy: user._id });
  },
});

export const setStatus = mutation({
  args: { id: v.id("jobPostings"), status: statusValidator },
  handler: async (ctx, { id, status }) => {
    const { user } = await requireEditor(ctx);
    await ctx.db.patch("jobPostings", id, { status, updatedBy: user._id });
  },
});

export const remove = mutation({
  args: { id: v.id("jobPostings") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    await ctx.db.delete("jobPostings", id);
  },
});
