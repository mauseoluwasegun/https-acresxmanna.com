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
    status: statusValidator,
    updatedBy: v.optional(v.string()),
  })
    .index("by_slug_locale", ["slug", "locale"])
    .index("by_locale_status", ["locale", "status"]),

  jobPostings: defineTable({
    slug: v.string(),
    locale: localeValidator,
    title: v.string(),
    department: v.string(),
    location: v.string(),
    employmentType: v.string(),
    description: v.string(),
    status: statusValidator,
    updatedBy: v.optional(v.string()),
  })
    .index("by_slug_locale", ["slug", "locale"])
    .index("by_locale_status", ["locale", "status"]),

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
  })
    .index("by_slug_locale", ["slug", "locale"])
    .index("by_locale_status", ["locale", "status"])
    .index("by_publishedAt", ["publishedAt"]),

  mediaAssets: defineTable({
    storageId: v.id("_storage"),
    filename: v.string(),
    contentType: v.optional(v.string()),
    uploadedBy: v.optional(v.string()),
  }).index("by_storageId", ["storageId"]),
});
