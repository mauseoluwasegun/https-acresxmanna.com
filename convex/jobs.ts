import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { localeValidator, statusValidator } from "./schema";
import { requireEditor } from "./lib/authz";
import { slugify } from "./lib/translation";

const jobFields = {
  slug: v.string(),
  locale: localeValidator,
  title: v.string(),
  department: v.string(),
  location: v.string(),
  employmentType: v.string(),
  description: v.string(),
  coverImage: v.optional(v.id("_storage")),
  status: statusValidator,
};

/** Public: open roles for one locale, falling back to English when untranslated. */
export const listPublished = query({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) => {
    const rows = await ctx.db
      .query("jobPostings")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", locale).eq("status", "PUBLISHED"),
      )
      .take(200);

    if (rows.length > 0 || locale === "en") return rows;

    // Background translation has not produced this locale yet — show the
    // English roles rather than an empty page.
    return await ctx.db
      .query("jobPostings")
      .withIndex("by_locale_status", (q) =>
        q.eq("locale", "en").eq("status", "PUBLISHED"),
      )
      .take(200);
  },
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
    if (doc && doc.status === "PUBLISHED") return doc;
    if (locale === "en") return null;

    const fallback = await ctx.db
      .query("jobPostings")
      .withIndex("by_slug_locale", (q) =>
        q.eq("slug", slug).eq("locale", "en"),
      )
      .unique();
    return fallback && fallback.status === "PUBLISHED" ? fallback : null;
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
    const id = await ctx.db.insert("jobPostings", {
      ...args,
      departmentKey: slugify(args.department),
      sourceLocale: args.locale,
      translationGroup: crypto.randomUUID(),
      translatedBy: "HUMAN",
      updatedBy: user._id,
    });

    // Publishing schedules the background translation into the other locales.
    if (args.status === "PUBLISHED") {
      await ctx.scheduler.runAfter(0, internal.translate.job, { id });
    }
    return id;
  },
});

export const update = mutation({
  args: { id: v.id("jobPostings"), ...jobFields },
  handler: async (ctx, { id, ...fields }) => {
    const { user } = await requireEditor(ctx);
    const existing = await ctx.db.get("jobPostings", id);
    if (!existing) throw new Error("Job posting not found.");

    await ctx.db.patch("jobPostings", id, {
      ...fields,
      departmentKey: slugify(fields.department),
      sourceLocale: existing.sourceLocale ?? fields.locale,
      // An editor saving a machine translation takes ownership of it, so the
      // background pipeline will leave their wording alone from now on.
      translatedBy: "HUMAN",
      updatedBy: user._id,
    });

    if (fields.status === "PUBLISHED" && existing.translatedBy !== "MACHINE") {
      await ctx.scheduler.runAfter(0, internal.translate.job, { id });
    }
  },
});

export const setStatus = mutation({
  args: { id: v.id("jobPostings"), status: statusValidator },
  handler: async (ctx, { id, status }) => {
    const { user } = await requireEditor(ctx);
    const existing = await ctx.db.get("jobPostings", id);
    if (!existing) throw new Error("Job posting not found.");

    await ctx.db.patch("jobPostings", id, { status, updatedBy: user._id });

    if (status === "PUBLISHED" && existing.translatedBy !== "MACHINE") {
      await ctx.scheduler.runAfter(0, internal.translate.job, { id });
    }
  },
});

/** Deleting a posting also removes every machine translation of it. */
export const remove = mutation({
  args: { id: v.id("jobPostings") },
  handler: async (ctx, { id }) => {
    await requireEditor(ctx);
    const doc = await ctx.db.get("jobPostings", id);

    if (doc?.translationGroup) {
      const siblings = await ctx.db
        .query("jobPostings")
        .withIndex("by_translationGroup", (q) =>
          q.eq("translationGroup", doc.translationGroup),
        )
        .take(50);
      for (const sibling of siblings) {
        if (sibling._id !== id) await ctx.db.delete("jobPostings", sibling._id);
      }
    }

    await ctx.db.delete("jobPostings", id);
  },
});
