import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  localeValidator,
  pageSectionValidator,
  statusValidator,
} from "./schema";
import { requireEditor } from "./lib/authz";

const pageFields = {
  slug: v.string(),
  locale: localeValidator,
  title: v.string(),
  sections: v.array(pageSectionValidator),
  status: statusValidator,
};

/** Public: published pages for one locale. */
export const listPublished = query({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) =>
    await ctx.db
      .query("pages")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", locale).eq("status", "PUBLISHED"),
      )
      .take(200),
});

/** Public: a single published page. Drafts are never returned. */
export const getPublished = query({
  args: { slug: v.string(), locale: localeValidator },
  handler: async (ctx, { slug, locale }) => {
    const doc = await ctx.db
      .query("pages")
      .withIndex("by_slug_locale", (q) =>
        q.eq("slug", slug).eq("locale", locale),
      )
      .unique();
    return doc && doc.status === "PUBLISHED" ? doc : null;
  },
});

/** Admin: every page, drafts included. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireEditor(ctx);
    return await ctx.db.query("pages").take(500);
  },
});

export const get = query({
  args: { id: v.id("pages") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    return await ctx.db.get("pages", id);
  },
});

export const create = mutation({
  args: pageFields,
  handler: async (ctx, args) => {
    const { user } = await requireEditor(ctx);
    return await ctx.db.insert("pages", { ...args, updatedBy: user._id });
  },
});

export const update = mutation({
  args: { id: v.id("pages"), ...pageFields },
  handler: async (ctx, { id, ...fields }) => {
    const { user } = await requireEditor(ctx);
    await ctx.db.patch("pages", id, { ...fields, updatedBy: user._id });
  },
});

export const setStatus = mutation({
  args: { id: v.id("pages"), status: statusValidator },
  handler: async (ctx, { id, status }) => {
    const { user } = await requireEditor(ctx);
    await ctx.db.patch("pages", id, { status, updatedBy: user._id });
  },
});

export const remove = mutation({
  args: { id: v.id("pages") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    await ctx.db.delete("pages", id);
  },
});
