import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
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

/** Attaches the resolved cover image URL so listings render in one round trip. */
async function withCoverUrl(ctx: QueryCtx, post: Doc<"blogPosts">) {
  return {
    ...post,
    coverImageUrl: post.coverImage
      ? await ctx.storage.getUrl(post.coverImage)
      : null,
  };
}

async function publishedForLocale(ctx: QueryCtx, locale: Doc<"blogPosts">["locale"]) {
  const posts = await ctx.db
    .query("blogPosts")
    .withIndex("by_locale_status", (q) =>
      q.eq("locale", locale).eq("status", "PUBLISHED"),
    )
    .take(200);

  return posts.sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
}

/**
 * Public: published posts for one locale, newest first. Drafts are never
 * returned, and a locale with no translation yet falls back to English.
 */
export const listPublished = query({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) => {
    let posts = await publishedForLocale(ctx, locale);
    if (posts.length === 0 && locale !== "en") {
      posts = await publishedForLocale(ctx, "en");
    }
    return await Promise.all(posts.map((post) => withCoverUrl(ctx, post)));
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
    if (doc && doc.status === "PUBLISHED") return await withCoverUrl(ctx, doc);
    if (locale === "en") return null;

    const fallback = await ctx.db
      .query("blogPosts")
      .withIndex("by_slug_locale", (q) =>
        q.eq("slug", slug).eq("locale", "en"),
      )
      .unique();
    return fallback && fallback.status === "PUBLISHED"
      ? await withCoverUrl(ctx, fallback)
      : null;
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
      args.status === "PUBLISHED"
        ? (args.publishedAt ?? Date.now())
        : args.publishedAt;

    const id = await ctx.db.insert("blogPosts", {
      ...args,
      publishedAt,
      sourceLocale: args.locale,
      translationGroup: crypto.randomUUID(),
      translatedBy: "HUMAN",
      updatedBy: user._id,
    });

    if (args.status === "PUBLISHED") {
      await ctx.scheduler.runAfter(0, internal.translate.post, { id });
    }
    return id;
  },
});

export const update = mutation({
  args: { id: v.id("blogPosts"), ...postFields },
  handler: async (ctx, { id, ...fields }) => {
    const { user } = await requireEditor(ctx);
    const existing = await ctx.db.get("blogPosts", id);
    if (!existing) throw new Error("Post not found.");

    const publishedAt =
      fields.status === "PUBLISHED"
        ? (fields.publishedAt ?? Date.now())
        : fields.publishedAt;

    await ctx.db.patch("blogPosts", id, {
      ...fields,
      publishedAt,
      sourceLocale: existing.sourceLocale ?? fields.locale,
      // An editor saving a machine translation takes ownership of it, so the
      // background pipeline will leave their wording alone from now on.
      translatedBy: "HUMAN",
      updatedBy: user._id,
    });

    if (fields.status === "PUBLISHED" && existing.translatedBy !== "MACHINE") {
      await ctx.scheduler.runAfter(0, internal.translate.post, { id });
    }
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

    if (status === "PUBLISHED" && existing.translatedBy !== "MACHINE") {
      await ctx.scheduler.runAfter(0, internal.translate.post, { id });
    }
  },
});

/** Deleting a post also removes every machine translation of it. */
export const remove = mutation({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    const doc = await ctx.db.get("blogPosts", id);

    if (doc?.translationGroup) {
      const siblings = await ctx.db
        .query("blogPosts")
        .withIndex("by_translationGroup", (q) =>
          q.eq("translationGroup", doc.translationGroup),
        )
        .take(50);
      for (const sibling of siblings) {
        if (sibling._id !== id) await ctx.db.delete("blogPosts", sibling._id);
      }
    }

    await ctx.db.delete("blogPosts", id);
  },
});
