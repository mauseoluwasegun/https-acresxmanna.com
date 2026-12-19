import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";

type AuthServer = ReturnType<typeof convexBetterAuthNextJs>;

let cached: AuthServer | null = null;

/**
 * Lazily construct the Convex + Better Auth server helpers. Building lazily
 * keeps `next build` working in environments where the Convex environment
 * variables are not present (for example a CI type-check run).
 */
export function getAuthServer(): AuthServer {
  if (cached) return cached;

  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;

  if (!convexUrl || !convexSiteUrl) {
    throw new Error(
      "Convex environment variables are missing. Set NEXT_PUBLIC_CONVEX_URL and NEXT_PUBLIC_CONVEX_SITE_URL.",
    );
  }

  cached = convexBetterAuthNextJs({ convexUrl, convexSiteUrl });
  return cached;
}

/** A Convex JWT for the signed-in user, or undefined when anonymous. */
export function getToken() {
  return getAuthServer().getToken();
}

/** True when the current request carries a valid Better Auth session. */
export function isAuthenticated() {
  return getAuthServer().isAuthenticated();
}
