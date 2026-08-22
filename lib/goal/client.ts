// ─────────────────────────────────────────────────────────────
// GOAL API — server-side client (goal-api.com).
//
// Security:
//  • The API key lives ONLY here (process.env.GOAL_API_KEY).
//  • Sent as `Authorization: Bearer gapi_…`. Never sent to the
//    browser / client JS / public env vars.
//
// Resilience: in-memory TTL cache + stale-while-revalidate (reuses
// lib/cache.ts). On failure we serve the next source (ZST → seed),
// never a crash.
//
// Docs: https://goal-api.com/documentation
// Envelope: { success:boolean, data:any, pagination?:{...} }
// ─────────────────────────────────────────────────────────────

import { cacheGet, cacheGetStale, cacheSet } from "@/lib/cache";

export const BASE = process.env.GOAL_BASE_URL || "https://api.goal-api.com/v1";
const API_KEY = process.env.GOAL_API_KEY || "";

export interface GoalCallOptions {
  ttl?: number;
  params?: Record<string, string | number | undefined>;
}

export interface GoalResult<T> {
  ok: boolean;
  data: T | null;
  stale: boolean;
  cachedAt?: number;
  httpStatus?: number;
  error?: string;
}

interface GoalEnvelope<T> {
  success: boolean;
  data: T;
  pagination?: unknown;
}

export async function goalGet<T>(path: string, opts: GoalCallOptions = {}): Promise<GoalResult<T>> {
  const ttl = opts.ttl ?? 30_000;
  const cacheKey = `goal:${path}?${JSON.stringify(opts.params || {})}`;

  const fresh = cacheGet<GoalResult<T>>(cacheKey);
  if (fresh.hit && fresh.value) return { ...fresh.value, stale: false };

  if (!API_KEY) {
    return { ok: false, data: null, stale: false, error: "GOAL_API_KEY not set" };
  }

  const url = new URL(`${BASE}${path}`);
  if (opts.params) {
    for (const [k, v] of Object.entries(opts.params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }

  try {
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${API_KEY}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const json = (await res.json()) as GoalEnvelope<T>;
    if (!res.ok || json.success === false) {
      throw new Error((json as any)?.error || (json as any)?.message || `HTTP ${res.status}`);
    }
    const result: GoalResult<T> = {
      ok: true,
      data: json.data ?? null,
      stale: false,
      cachedAt: Date.now(),
      httpStatus: res.status,
    };
    cacheSet(cacheKey, result, ttl);
    return result;
  } catch (err) {
    const stale = cacheGetStale<GoalResult<T>>(cacheKey);
    if (stale.hit && stale.value) return { ...stale.value, stale: true };
    return { ok: false, data: null, stale: false, error: err instanceof Error ? err.message : String(err) };
  }
}
