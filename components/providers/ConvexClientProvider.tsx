"use client";

import type { ReactNode } from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { authClient } from "@/lib/auth-client";

let client: ConvexReactClient | null = null;

function getConvexClient(): ConvexReactClient {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_CONVEX_URL is not set.");
  }

  client = new ConvexReactClient(url);
  return client;
}

/**
 * Provides an authenticated Convex client to the admin dashboard. `initialToken`
 * is fetched on the server so the first render is already authenticated.
 */
export function ConvexClientProvider({
  children,
  initialToken,
}: {
  children: ReactNode;
  initialToken?: string | null;
}) {
  return (
    <ConvexBetterAuthProvider
      client={getConvexClient()}
      authClient={authClient}
      initialToken={initialToken}
    >
      {children}
    </ConvexBetterAuthProvider>
  );
}
