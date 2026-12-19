"use client";

import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";

/**
 * Browser-side Better Auth client. The `convexClient()` plugin lets Convex
 * authenticate requests made through the React client.
 */
export const authClient = createAuthClient({
  plugins: [convexClient()],
});
