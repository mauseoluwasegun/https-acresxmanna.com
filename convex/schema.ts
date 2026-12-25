import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/** Locales supported by the marketing site (mirrors i18n/routing.ts). */
export const localeValidator = v.union(
  v.literal("en"),
  v.literal("fr"),
  v.literal("tw"),
  v.literal("es"),
  v.literal("ru"),
  v.literal("pt"),
  v.literal("de"),
  v.literal("it"),
  v.literal("ar"),
  v.literal("zh-CN"),
  v.literal("nl"),
);

/** Editorial state shared by every content type. */
export const statusValidator = v.union(
  v.literal("DRAFT"),
  v.literal("PUBLISHED"),
);

/** Admin roles. Authorization is enforced in Convex, never on the client. */
export const roleValidator = v.union(v.literal("ADMIN"), v.literal("EDITOR"));

/** A single block of a managed site page. */
export const pageSectionValidator = v.object({
  heading: v.string(),
  body: v.string(),
});

/** Whether a document was written by a person or produced by AI translation. */
export const translatedByValidator = v.union(
  v.literal("HUMAN"),
  v.literal("MACHINE"),
);

/**
 * Every locale version of one piece of content shares a `translationGroup`, so
 * the machine translations created from an English source can be found (and
 * replaced) without guessing at slugs.
 */
const translationFields = {
  translationGroup: v.optional(v.string()),
  sourceLocale: v.optional(localeValidator),
  translatedBy: v.optional(translatedByValidator),
};

export default defineSchema({
  /**
   * Roles are kept in our own table keyed by the Better Auth user id rather
   * than in Better Auth's user schema, so we never depend on customising the
   * component's own tables.
   */
  userRoles: defineTable({
    userId: v.string(),
    email: v.optional(v.string()),
    role: roleValidator,
  })
    .index("by_userId", ["userId"])
    .index("by_role", ["role"]),

  pages: defineTable({
    slug: v.string(),
    locale: localeValidator,
    title: v.string(),
    sections: v.array(pageSectionValidator),
    coverImage: v.optional(v.id("_storage")),
    status: statusValidator,
    updatedBy: v.optional(v.string()),
    ...translationFields,
  })
    .index("by_slug_locale", ["slug", "locale"])
    .index("by_locale_status", ["locale", "status"])
    .index("by_translationGroup", ["translationGroup", "locale"]),

  jobPostings: defineTable({
    slug: v.string(),
    locale: localeValidator,
    title: v.string(),
    department: v.string(),
    // Stable, language-independent key for the team. The displayed `department`
    // label is translated per locale, but grouping in the listing uses this so
    // every language groups roles identically.
    departmentKey: v.optional(v.string()),
    location: v.string(),
    employmentType: v.string(),
    description: v.string(),
    coverImage: v.optional(v.id("_storage")),
    status: statusValidator,
    updatedBy: v.optional(v.string()),
    ...translationFields,
  })
    .index("by_slug_locale", ["slug", "locale"])
    .index("by_locale_status", ["locale", "status"])
    .index("by_translationGroup", ["translationGroup", "locale"]),

  blogPosts: defineTable({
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
    updatedBy: v.optional(v.string()),
    ...translationFields,
  })
    .index("by_slug_locale", ["slug", "locale"])
    .index("by_locale_status", ["locale", "status"])
    .index("by_publishedAt", ["publishedAt"])
    .index("by_translationGroup", ["translationGroup", "locale"]),

  mediaAssets: defineTable({
    storageId: v.id("_storage"),
    filename: v.string(),
    contentType: v.optional(v.string()),
    uploadedBy: v.optional(v.string()),
  }).index("by_storageId", ["storageId"]),
});
