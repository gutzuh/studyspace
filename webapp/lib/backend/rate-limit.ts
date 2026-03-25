import { getBackendState } from "@/lib/backend/state";

type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

export function consumeRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const state = getBackendState();
  const now = Date.now();
  const effectiveLimit = Math.max(1, Math.floor(options.limit));
  const effectiveWindowMs = Math.max(1_000, Math.floor(options.windowMs));

  const bucket = state.rateLimitBuckets.get(key);
  if (!bucket || now - bucket.windowStart >= effectiveWindowMs) {
    state.rateLimitBuckets.set(key, {
      count: 1,
      windowStart: now,
    });

    return {
      allowed: true,
      remaining: Math.max(0, effectiveLimit - 1),
      retryAfterMs: 0,
    };
  }

  if (bucket.count >= effectiveLimit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, effectiveWindowMs - (now - bucket.windowStart)),
    };
  }

  bucket.count += 1;

  return {
    allowed: true,
    remaining: Math.max(0, effectiveLimit - bucket.count),
    retryAfterMs: 0,
  };
}
