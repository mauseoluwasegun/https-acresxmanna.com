import { fetchQuery } from "convex/nextjs";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";

/**
 * Runs a public Convex query from a server component and degrades to `null`
 * when the deployment is not configured or unreachable, so the marketing site
 * always renders even before the CMS backend has been provisioned.
 */
export async function fetchPublic<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query>,
): Promise<FunctionReturnType<Query> | null> {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) return null;

  try {
    return await fetchQuery(query, args);
  } catch (error) {
    console.error("[convex] public query failed:", error);
    return null;
  }
}
