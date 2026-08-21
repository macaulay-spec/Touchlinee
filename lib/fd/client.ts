// ─────────────────────────────────────────────────────────────
// football-data.org — server-side client (spec §15–16).
//
// Security:
//  • The API token lives ONLY here (process.env.FOOTBALL_DATA_API_KEY).
//  • Never sent to the browser / client JS / public env vars.
//
// Resilience: in-memory TTL cache + stale-while-revalidate (reuses
// lib/cache.ts). If the provider is unreachable we fall back to the
// next source (ZST → seed), never a crash.
// ─────────────────────────────────────────────────────────────

import { cacheGet, cacheGetStale, cacheSet } from "@/lib/cache";

const BASE = "https://api.football-data.org/v4";
const API_KEY = process.env.FOOTBALL_DATA_API_KEY || "";

export interface FdCallOptions {
  /** TTL in ms. */
  ttl?: number;
  params?: Record<string, string | number | undefined>;
}

export interface FdResult<T> {
  ok: boolean;
  data: T | null;
  stale: boolean;
  cachedAt?: number;
  httpStatus?: number;
  error?: string;
}

export async function fdGet<T>(path: string, opts: FdCallOptions = {}): Promise<FdResult<T>> {
  const ttl = opts.ttl ?? 60_000;
  const cacheKey = `fd:${path}?${JSON.stringify(opts.params || {})}`;

  const fresh = cacheGet<FdResult<T>>(cacheKey);
  if (fresh.hit && fresh.value) return { ...fresh.value, stale: false };

  if (!API_KEY) {
    return { ok: false, data: null, stale: false, error: "FOOTBALL_DATA_API_KEY not set" };
  }

  const url = new URL(`${BASE}${path}`);
  if (opts.params) {
    for (const [k, v] of Object.entries(opts.params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }

  try {
    const res = await fetch(url.toString(), {
      headers: { "X-Auth-Token": API_KEY, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const json = await res.json();
    if (!res.ok) {
      const msg = (json as any)?.message || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const result: FdResult<T> = {
      ok: true,
      data: json as T,
      stale: false,
      cachedAt: Date.now(),
      httpStatus: res.status,
    };
    cacheSet(cacheKey, result, ttl);
    return result;
  } catch (err) {
    const stale = cacheGetStale<FdResult<T>>(cacheKey);
    if (stale.hit && stale.value) return { ...stale.value, stale: true };
    return { ok: false, data: null, stale: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Map a ZST league key → football-data.org competition code. */
export const FD_LEAGUE_CODES: Record<string, string> = {
  epl: "PL",
  laliga: "PD",
  bundesliga: "BL1",
  seriea: "SA",
  ligue1: "FL1",
  ucl: "CL",
  uel: "EL",
  eredivisie: "DED",
  liga: "PPL",
  mls: "MLS",
};
