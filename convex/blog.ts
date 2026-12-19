import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { localeValidator, statusValidator } from "./schema";
import { requireEditor } from "./lib/authz";

const postFields = {
  slug: v.string(),
  locale: localeValidator,
  title: v.string(),
  excerpt: v.string(),
  content: v.string(),
  coverImage: v.optional(v.id("_storage")),
  category: v.string(),
  tags: v.array(v.string()),
  author: v.string(),
  status: statusValidator,
  publishedAt: v.optional(v.number()),
};

/**
 * Public: published posts for one locale, newest first.
 * Drafts are never returned.
 */
export const listPublished = query({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) => {
    const posts = await ctx.db
      .query("blogPosts")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", locale).eq("status", "PUBLISHED"),
      )
      .take(200);

    const ordered = posts.sort(
      (a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0),
    );

    // Resolve cover images once so the listing renders without extra calls.
    return await Promise.all(
      ordered.map(async (post) => ({
        ...post,
        coverImageUrl: post.coverImage
          ? await ctx.storage.getUrl(post.coverImage)
          : null,
      })),
    );
  },
});

/** Public: a single published post. Drafts are never returned. */
export const getPublished = query({
  args: { slug: v.string(), locale: localeValidator },
  handler: async (ctx, { slug, locale }) => {
    const doc = await ctx.db
      .query("blogPosts")
      .withIndex("by_slug_locale", (q) =>
        q.eq("slug", slug).eq("locale", locale),
      )
      .unique();

    if (!doc || doc.status !== "PUBLISHED") return null;

    return {
      ...doc,
      coverImageUrl: doc.coverImage
        ? await ctx.storage.getUrl(doc.coverImage)
        : null,
    };
  },
});

/** Admin: every post, drafts included. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireEditor(ctx);
    return await ctx.db.query("blogPosts").take(500);
  },
});

export const get = query({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    return await ctx.db.get("blogPosts", id);
  },
});

/**
 * Editors and admins may create posts. A post only becomes visible to the
 * public when its status is PUBLISHED; publishing stamps `publishedAt`.
 */
export const create = mutation({
  args: postFields,
  handler: async (ctx, args) => {
    const { user } = await requireEditor(ctx);
    const publishedAt =
      args.status === "PUBLISHED" ? (args.publishedAt ?? Date.now()) : args.publishedAt;
    return await ctx.db.insert("blogPosts", {
      ...args,
      publishedAt,
      updatedBy: user._id,
    });
  },
});

export const update = mutation({
  args: { id: v.id("blogPosts"), ...postFields },
  handler: async (ctx, { id, ...fields }) => {
    const { user } = await requireEditor(ctx);
    const publishedAt =
      fields.status === "PUBLISHED" ? (fields.publishedAt ?? Date.now()) : fields.publishedAt;
    await ctx.db.patch("blogPosts", id, {
      ...fields,
      publishedAt,
      updatedBy: user._id,
    });
  },
});

export const setStatus = mutation({
  args: { id: v.id("blogPosts"), status: statusValidator },
  handler: async (ctx, { id, status }) => {
    const { user } = await requireEditor(ctx);
    const existing = await ctx.db.get("blogPosts", id);
    if (!existing) throw new Error("Post not found.");

    await ctx.db.patch("blogPosts", id, {
      status,
      publishedAt:
        status === "PUBLISHED"
          ? (existing.publishedAt ?? Date.now())
          : existing.publishedAt,
      updatedBy: user._id,
    });
  },
});

export const remove = mutation({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    await ctx.db.delete("blogPosts", id);
  },
});
