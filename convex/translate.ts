"use node";

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { translateFields, type TranslatableFields } from "./lib/gemini";
import { ALL_LOCALES } from "./lib/translation";

/**
 * Background translation. When an editor publishes a document written in one
 * language, the mutation that published it schedules the matching action here.
 * Each action makes one Gemini call per remaining locale and writes the result
 * as a PUBLISHED machine translation, so every language goes live at once with
 * no extra work for the admin.
 *
 * Actions are the only place external I/O may happen; the writes go through the
 * internal mutations in `convex/translateData.ts`.
 */

/** Keeps a translated string, falling back to the source text if the model omitted it. */
function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

type Sections = { heading: string; body: string }[];

function sections(value: unknown, fallback: Sections): Sections {
  if (!Array.isArray(value) || value.length !== fallback.length) return fallback;
  return fallback.map((item, index) => {
    const candidate = value[index];
    const record =
      candidate && typeof candidate === "object"
        ? (candidate as Record<string, unknown>)
        : {};
    return {
      heading: text(record.heading, item.heading),
      body: text(record.body, item.body),
    };
  });
}

function tags(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const list = value.filter(
    (item): item is string => typeof item === "string" && item.trim().length > 0,
  );
  return list.length > 0 ? list : fallback;
}

export const job = internalAction({
  args: { id: v.id("jobPostings") },
  handler: async (ctx, { id }) => {
    const source = await ctx.runQuery(internal.translateData.getJob, { id });
    if (!source || source.translatedBy === "MACHINE") return;
    if (source.status !== "PUBLISHED") return;

    const sourceLocale = source.sourceLocale ?? source.locale;
    const fields: TranslatableFields = {
      title: source.title,
      department: source.department,
      location: source.location,
      employmentType: source.employmentType,
      description: source.description,
    };

    for (const targetLocale of ALL_LOCALES) {
      if (targetLocale === sourceLocale) continue;
      try {
        const translated = await translateFields({
          sourceLocale,
          targetLocale,
          fields,
        });
        await ctx.runMutation(internal.translateData.upsertJob, {
          sourceId: id,
          targetLocale,
          fields: {
            title: text(translated.title, source.title),
            department: text(translated.department, source.department),
            location: text(translated.location, source.location),
            employmentType: text(
              translated.employmentType,
              source.employmentType,
            ),
            description: text(translated.description, source.description),
          },
        });
      } catch (error) {
        console.error(
          `[translate] job ${id} → ${targetLocale} failed:`,
          error,
        );
      }
    }
  },
});

export const page = internalAction({
  args: { id: v.id("pages") },
  handler: async (ctx, { id }) => {
    const source = await ctx.runQuery(internal.translateData.getPage, { id });
    if (!source || source.translatedBy === "MACHINE") return;
    if (source.status !== "PUBLISHED") return;

    const sourceLocale = source.sourceLocale ?? source.locale;
    const fields: TranslatableFields = {
      title: source.title,
      sections: source.sections,
    };

    for (const targetLocale of ALL_LOCALES) {
      if (targetLocale === sourceLocale) continue;
      try {
        const translated = await translateFields({
          sourceLocale,
          targetLocale,
          fields,
        });
        await ctx.runMutation(internal.translateData.upsertPage, {
          sourceId: id,
          targetLocale,
          fields: {
            title: text(translated.title, source.title),
            sections: sections(translated.sections, source.sections),
          },
        });
      } catch (error) {
        console.error(
          `[translate] page ${id} → ${targetLocale} failed:`,
          error,
        );
      }
    }
  },
});

export const post = internalAction({
  args: { id: v.id("blogPosts") },
  handler: async (ctx, { id }) => {
    const source = await ctx.runQuery(internal.translateData.getPost, { id });
    if (!source || source.translatedBy === "MACHINE") return;
    if (source.status !== "PUBLISHED") return;

    const sourceLocale = source.sourceLocale ?? source.locale;
    const fields: TranslatableFields = {
      title: source.title,
      excerpt: source.excerpt,
      content: source.content,
      category: source.category,
      tags: source.tags,
      author: source.author,
    };

    for (const targetLocale of ALL_LOCALES) {
      if (targetLocale === sourceLocale) continue;
      try {
        const translated = await translateFields({
          sourceLocale,
          targetLocale,
          fields,
        });
        await ctx.runMutation(internal.translateData.upsertPost, {
          sourceId: id,
          targetLocale,
          fields: {
            title: text(translated.title, source.title),
            excerpt: text(translated.excerpt, source.excerpt),
            content: text(translated.content, source.content),
            category: text(translated.category, source.category),
            tags: tags(translated.tags, source.tags),
            author: text(translated.author, source.author),
          },
        });
      } catch (error) {
        console.error(
          `[translate] post ${id} → ${targetLocale} failed:`,
          error,
        );
      }
    }
  },
});
