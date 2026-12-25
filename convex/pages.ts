import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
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
  coverImage: v.optional(v.id("_storage")),
  status: statusValidator,
};

/** Public: published pages for one locale, falling back to English. */
export const listPublished = query({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) => {
    const rows = await ctx.db
      .query("pages")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", locale).eq("status", "PUBLISHED"),
      )
      .take(200);

    if (rows.length > 0 || locale === "en") return rows;

    return await ctx.db
      .query("pages")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", "en").eq("status", "PUBLISHED"),
      )
      .take(200);
  },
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
    if (doc && doc.status === "PUBLISHED") return doc;
    if (locale === "en") return null;

    const fallback = await ctx.db
      .query("pages")
      .withIndex("by_slug_locale", (q) => q.eq("slug", slug).eq("locale", "en"))
      .unique();
    return fallback && fallback.status === "PUBLISHED" ? fallback : null;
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
    const id = await ctx.db.insert("pages", {
      ...args,
      sourceLocale: args.locale,
      translationGroup: crypto.randomUUID(),
      translatedBy: "HUMAN",
      updatedBy: user._id,
    });

    if (args.status === "PUBLISHED") {
      await ctx.scheduler.runAfter(0, internal.translate.page, { id });
    }
    return id;
  },
});

export const update = mutation({
  args: { id: v.id("pages"), ...pageFields },
  handler: async (ctx, { id, ...fields }) => {
    const { user } = await requireEditor(ctx);
    const existing = await ctx.db.get("pages", id);
    if (!existing) throw new Error("Page not found.");

    await ctx.db.patch("pages", id, {
      ...fields,
      sourceLocale: existing.sourceLocale ?? fields.locale,
      // Saving from the editor makes this version human-authored. That claims
      // ownership of a machine translation the editor has just rewritten, so a
      // later re-publish of the source can never overwrite their work.
      translatedBy: "HUMAN",
      updatedBy: user._id,
    });

    if (fields.status === "PUBLISHED" && existing.translatedBy !== "MACHINE") {
      await ctx.scheduler.runAfter(0, internal.translate.page, { id });
    }
  },
});

export const setStatus = mutation({
  args: { id: v.id("pages"), status: statusValidator },
  handler: async (ctx, { id, status }) => {
    const { user } = await requireEditor(ctx);
    const existing = await ctx.db.get("pages", id);
    if (!existing) throw new Error("Page not found.");

    await ctx.db.patch("pages", id, { status, updatedBy: user._id });

    if (status === "PUBLISHED" && existing.translatedBy !== "MACHINE") {
      await ctx.scheduler.runAfter(0, internal.translate.page, { id });
    }
  },
});

/** Deleting a page also removes every machine translation of it. */
export const remove = mutation({
  args: { id: v.id("pages") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    const doc = await ctx.db.get("pages", id);

    if (doc?.translationGroup) {
      const siblings = await ctx.db
        .query("pages")
        .withIndex("by_translationGroup", (q) =>
          q.eq("translationGroup", doc.translationGroup),
        )
        .take(50);
      for (const sibling of siblings) {
        if (sibling._id !== id) await ctx.db.delete("pages", sibling._id);
      }
    }

    await ctx.db.delete("pages", id);
  },
});
