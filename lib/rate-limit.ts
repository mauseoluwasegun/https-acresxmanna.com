/**
 * A minimal in-memory fixed-window rate limiter for public API routes.
 *
 * This is intentionally dependency-free and process-local: it protects the
 * login and careers endpoints from casual abuse. Distributed deployments that
 * need shared counters should swap this for a durable store.
 */

type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();

/**
 * Buckets are keyed by client IP, so an attacker rotating addresses would grow
 * this Map without bound. Sweep expired windows once it gets large enough to
 * matter — cheaper than a timer, and it keeps the hot path allocation-free.
 */
const MAX_BUCKETS = 10_000;

function prune(now: number) {
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) prune(now);

  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (entry.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { ok: true, remaining: limit - entry.count, retryAfterSeconds: 0 };
}

/** Derives a per-client key from the forwarding headers a proxy sets. */
export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  return `${scope}:${ip}`;
}
