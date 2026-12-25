import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { localeValidator, pageSectionValidator } from "./schema";

/**
 * Data access for the translation pipeline. Mutations and queries live here
 * (no "use node") so they run in Convex's default runtime; `convex/translate.ts`
 * holds the Node action that talks to Gemini and calls into this module.
 */

export const getPage = internalQuery({
  args: { id: v.id("pages") },
  handler: async (ctx, { id }) => await ctx.db.get("pages", id),
});

export const getJob = internalQuery({
  args: { id: v.id("jobPostings") },
  handler: async (ctx, { id }) => await ctx.db.get("jobPostings", id),
});

export const getPost = internalQuery({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, { id }) => await ctx.db.get("blogPosts", id),
});

/**
 * Writes (or refreshes) the machine translation of a page for one locale.
 * Human-authored localisations are never overwritten.
 */
export const upsertPage = internalMutation({
  args: {
    sourceId: v.id("pages"),
    targetLocale: localeValidator,
    fields: v.object({
      title: v.string(),
      sections: v.array(pageSectionValidator),
    }),
  },
  handler: async (ctx, { sourceId, targetLocale, fields }) => {
    const source = await ctx.db.get("pages", sourceId);
    if (!source) return null;

    const group = source.translationGroup ?? source.slug;
    const existing = await ctx.db
      .query("pages")
      .withIndex("by_translationGroup", (q) =>
        q.eq("translationGroup", group).eq("locale", targetLocale),
      )
      .unique();

    if (existing) {
      if (existing.translatedBy === "HUMAN") return null;
      await ctx.db.patch("pages", existing._id, {
        ...fields,
        slug: source.slug,
        coverImage: source.coverImage,
        status: source.status,
        translatedBy: "MACHINE",
      });
      return existing._id;
    }

    return await ctx.db.insert("pages", {
      ...fields,
      slug: source.slug,
      coverImage: source.coverImage,
      locale: targetLocale,
      status: source.status,
      sourceLocale: source.sourceLocale ?? source.locale,
      translationGroup: group,
      translatedBy: "MACHINE",
    });
  },
});

/** Writes (or refreshes) the machine translation of a job posting. */
export const upsertJob = internalMutation({
  args: {
    sourceId: v.id("jobPostings"),
    targetLocale: localeValidator,
    fields: v.object({
      title: v.string(),
      department: v.string(),
      location: v.string(),
      employmentType: v.string(),
      description: v.string(),
    }),
  },
  handler: async (ctx, { sourceId, targetLocale, fields }) => {
    const source = await ctx.db.get("jobPostings", sourceId);
    if (!source) return null;

    const group = source.translationGroup ?? source.slug;
    const existing = await ctx.db
      .query("jobPostings")
      .withIndex("by_translationGroup", (q) =>
        q.eq("translationGroup", group).eq("locale", targetLocale),
      )
      .unique();

    if (existing) {
      if (existing.translatedBy === "HUMAN") return null;
      await ctx.db.patch("jobPostings", existing._id, {
        ...fields,
        slug: source.slug,
        departmentKey: source.departmentKey,
        coverImage: source.coverImage,
        status: source.status,
        translatedBy: "MACHINE",
      });
      return existing._id;
    }

    return await ctx.db.insert("jobPostings", {
      ...fields,
      slug: source.slug,
      locale: targetLocale,
      departmentKey: source.departmentKey,
      coverImage: source.coverImage,
      status: source.status,
      sourceLocale: source.sourceLocale ?? source.locale,
      translationGroup: group,
      translatedBy: "MACHINE",
    });
  },
});

/** Writes (or refreshes) the machine translation of a blog post. */
export const upsertPost = internalMutation({
  args: {
    sourceId: v.id("blogPosts"),
    targetLocale: localeValidator,
    fields: v.object({
      title: v.string(),
      excerpt: v.string(),
      content: v.string(),
      category: v.string(),
      tags: v.array(v.string()),
      author: v.string(),
    }),
  },
  handler: async (ctx, { sourceId, targetLocale, fields }) => {
    const source = await ctx.db.get("blogPosts", sourceId);
    if (!source) return null;

    const group = source.translationGroup ?? source.slug;
    const existing = await ctx.db
      .query("blogPosts")
      .withIndex("by_translationGroup", (q) =>
        q.eq("translationGroup", group).eq("locale", targetLocale),
      )
      .unique();

    if (existing) {
      if (existing.translatedBy === "HUMAN") return null;
      await ctx.db.patch("blogPosts", existing._id, {
        ...fields,
        slug: source.slug,
        coverImage: source.coverImage,
        publishedAt: source.publishedAt,
        status: source.status,
        translatedBy: "MACHINE",
      });
      return existing._id;
    }

    return await ctx.db.insert("blogPosts", {
      ...fields,
      slug: source.slug,
      locale: targetLocale,
      coverImage: source.coverImage,
      publishedAt: source.publishedAt,
      status: source.status,
      sourceLocale: source.sourceLocale ?? source.locale,
      translationGroup: group,
      translatedBy: "MACHINE",
    });
  },
});
