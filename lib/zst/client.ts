// ─────────────────────────────────────────────────────────────
// ZST LABS — server-side client (spec §17–19).
//
// Security rules:
//  • The API key lives ONLY here (from process.env.ZST_API_KEY).
//  • It is never sent to the browser, never in client JS, never
//    in a public env var.
//
// Resilience (spec §40): in-memory TTL cache + stale-while-
// revalidate. If ZST is unreachable we serve the last good
// snapshot (or the real-data seed), never a crash.
// ─────────────────────────────────────────────────────────────

import { ZstEnvelope } from "./types";
import { cacheGet, cacheGetStale, cacheSet } from "@/lib/cache";

const BASE = process.env.ZST_BASE_URL || "https://api.zstlab.cyou";
const API_KEY = process.env.ZST_API_KEY || "";

// Verify the key is present at build/run; missing means data layer
// will use seed fallback but we log clearly.
if (!API_KEY && process.env.NODE_ENV !== "production") {
  console.warn("[zst] ZST_API_KEY not set — using cached/seed data only.");
}

export interface ZstCallOptions {
  /** Cache TTL in ms. Default 30s. */
  ttl?: number;
  /** Query params to append (do NOT include apikey — added server-side). */
  params?: Record<string, string | number | undefined>;
}

export interface ZstResult<T> {
  ok: boolean;
  data: T | null;
  /** true when served from stale cache or seed because live failed */
  stale: boolean;
  cachedAt?: number;
  httpStatus?: number;
  /** "ratelimited" | "network" | "error" */
  errorKind?: "ratelimited" | "network" | "error";
  error?: string;
}

// 429-aware backoff: when ZST reports a rate limit, remember it so we
// don't hammer the exhausted key on every poll. Clears on the reported
// reset, or after a fallback window.
let rateLimitedUntil = 0;
let rateLimitResetAt = 0;
export function zstRateLimited(): boolean {
  return Date.now() < rateLimitedUntil;
}
export function zstRateLimitInfo() {
  return { rateLimited: zstRateLimited(), resetAt: rateLimitResetAt || null };
}

export async function zstGet<T>(path: string, opts: ZstCallOptions = {}): Promise<ZstResult<T>> {
  const ttl = opts.ttl ?? 30_000;
  const cacheKey = `${path}?${JSON.stringify(opts.params || {})}`;

  // 1) Fresh cache hit (even while rate limited — serve cached)
  const fresh = cacheGet<ZstResult<T>>(cacheKey);
  if (fresh.hit && fresh.value) {
    return { ...fresh.value, stale: false };
  }

  // 1b) If we know the key is rate-limited, don't waste a request.
  if (rateLimitedUntil > Date.now()) {
    const stale = cacheGetStale<ZstResult<T>>(cacheKey);
    if (stale.hit && stale.value) return { ...stale.value, stale: true };
    return {
      ok: false,
      data: null,
      stale: false,
      errorKind: "ratelimited",
      error: "ZST rate limit active",
    };
  }

  // 2) Build request
  const url = new URL(`${BASE}${path}`);
  if (opts.params) {
    for (const [k, v] of Object.entries(opts.params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }

  try {
    const res = await fetch(url.toString(), {
      headers: { "x-api-key": API_KEY, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const json = (await res.json()) as ZstEnvelope<T>;

    // 429 handling: enter backoff until the reported reset (default 1h).
    if (res.status === 429) {
      const resetIn = parseResetWindow(json.message);
      rateLimitResetAt = Date.now() + resetIn;
      rateLimitedUntil = Math.min(Date.now() + 60_000, rateLimitResetAt); // fallback window
      throw new Error(json.message || "Rate limit exceeded");
    }

    if (!res.ok || json.status === false) {
      throw new Error(json.message || json.error || `HTTP ${res.status}`);
    }

    // A successful call means we're not rate limited anymore.
    if (rateLimitedUntil > Date.now()) rateLimitedUntil = 0;

    const result: ZstResult<T> = {
      ok: true,
      data: json.data ?? null,
      stale: false,
      cachedAt: Date.now(),
      httpStatus: res.status,
    };
    cacheSet(cacheKey, result, ttl);
    return result;
  } catch (err) {
    // 3) Live fetch failed → stale-while-revalidate
    const stale = cacheGetStale<ZstResult<T>>(cacheKey);
    if (stale.hit && stale.value) {
      return { ...stale.value, stale: true };
    }
    const isRl = rateLimitedUntil > Date.now();
    return {
      ok: false,
      data: null,
      stale: false,
      errorKind: isRl ? "ratelimited" : "network",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Parse "Daily limit of 500 requests reached. Resets at midnight UTC." → ms until reset. */
function parseResetWindow(msg?: string): number {
  if (!msg) return 60 * 60_000;
  const m = /([\d:]+)\s*UTC/i.exec(msg);
  if (!m) return 60 * 60_000;
  const [h, min = 0] = m[1].split(":").map(Number);
  const now = new Date();
  const reset = new Date(now);
  reset.setUTCHours(h, min, 0, 0);
  if (reset.getTime() <= now.getTime()) reset.setUTCDate(reset.getUTCDate() + 1);
  return reset.getTime() - now.getTime();
}

export { BASE };
