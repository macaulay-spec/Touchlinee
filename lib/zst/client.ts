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
  error?: string;
}

export async function zstGet<T>(path: string, opts: ZstCallOptions = {}): Promise<ZstResult<T>> {
  const ttl = opts.ttl ?? 30_000;
  const cacheKey = `${path}?${JSON.stringify(opts.params || {})}`;

  // 1) Fresh cache hit
  const fresh = cacheGet<ZstResult<T>>(cacheKey);
  if (fresh.hit && fresh.value) {
    return { ...fresh.value, stale: false };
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

    if (!res.ok || json.status === false) {
      throw new Error(json.message || json.error || `HTTP ${res.status}`);
    }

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
    return {
      ok: false,
      data: null,
      stale: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export { BASE };
