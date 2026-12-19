import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";

/** A Convex context that can read the database. */
export type DbCtx = QueryCtx | MutationCtx;

export type CmsRole = "ADMIN" | "EDITOR";

/**
 * The signed-in Better Auth user, or null for an anonymous request.
 * Always resolve the caller from the session — never trust a client-supplied id.
 */
export async function currentUser(ctx: DbCtx) {
  return await authComponent.safeGetAuthUser(ctx);
}

async function roleFor(ctx: DbCtx, userId: string): Promise<CmsRole | null> {
  const row = await ctx.db
    .query("userRoles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();
  return row?.role ?? null;
}

/** The caller's CMS role, or null when signed out or not yet provisioned. */
export async function currentRole(ctx: DbCtx): Promise<CmsRole | null> {
  const user = await currentUser(ctx);
  if (!user) return null;
  return await roleFor(ctx, user._id);
}

/**
 * Require any content role. Throws for anonymous callers and for accounts that
 * have signed up but have not been granted a role.
 */
export async function requireEditor(ctx: DbCtx) {
  const user = await currentUser(ctx);
  if (!user) throw new Error("Not authenticated.");
  const role = await roleFor(ctx, user._id);
  if (!role) throw new Error("Your account is not authorised to manage content.");
  return { user, role };
}

/** Require the ADMIN role (user management + all content). */
export async function requireAdmin(ctx: DbCtx) {
  const { user, role } = await requireEditor(ctx);
  if (role !== "ADMIN") throw new Error("Administrator role required.");
  return { user, role };
}
