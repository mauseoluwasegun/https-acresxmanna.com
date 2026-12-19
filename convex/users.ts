import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { roleValidator } from "./schema";
import { currentUser, requireAdmin } from "./lib/authz";

/** The signed-in user plus their CMS role, used by the admin shell. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    if (!user) return null;

    const row = await ctx.db
      .query("userRoles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .unique();

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: row?.role ?? null,
    };
  },
});

/** ADMIN only: every provisioned CMS user. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("userRoles").take(200);
  },
});

/**
 * ADMIN only: grant or change a role. The initial ADMIN is created by signing
 * up once, then inserting a matching `userRoles` row from the Convex dashboard.
 */
export const setRole = mutation({
  args: {
    userId: v.string(),
    email: v.optional(v.string()),
    role: roleValidator,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db
      .query("userRoles")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .unique();

    if (existing) {
      await ctx.db.patch("userRoles", existing._id, {
        role: args.role,
        email: args.email,
      });
      return existing._id;
    }

    return await ctx.db.insert("userRoles", {
      userId: args.userId,
      email: args.email,
      role: args.role,
    });
  },
});

/** ADMIN only: revoke a user's CMS access. */
export const removeRole = mutation({
  args: { id: v.id("userRoles") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.delete("userRoles", id);
  },
});
