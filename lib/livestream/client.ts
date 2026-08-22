// ─────────────────────────────────────────────────────────────
// Football Live Streaming API (RapidAPI / 1xAPI) — server-side.
// Returns DIRECT HLS (.m3u8) / FLV / MPEG-DASH stream URLs per
// match, so Touchline can play them in its OWN native player
// (hls.js / <video>) instead of an iframe embed.
//
// Docs: https://football-live-streaming-api.p.rapidapi.com
// Auth: X-RapidAPI-Key + X-RapidAPI-Host (server-side only)
// Free tier: 50 req/day (Basic).
// ─────────────────────────────────────────────────────────────

import { cacheGet, cacheGetStale, cacheSet } from "@/lib/cache";

const HOST = "football-live-streaming-api.p.rapidapi.com";
const BASE = `https://${HOST}`;
const API_KEY = process.env.RAPIDAPI_KEY || process.env.FOOTBALL_LIVE_STREAM_KEY || "";

export interface HlsServer {
  name: string;
  url: string;
  header?: Record<string, string>;
  type?: string;
}
export interface HlsMatch {
  match_time: string;
  match_status: string;
  home_team_name: string;
  away_team_name: string;
  homeTeamScore?: string;
  awayTeamScore?: string;
  league_name?: string;
  servers?: HlsServer[];
  [k: string]: unknown;
}

export interface Loaded<T> {
  data: T;
  stale: boolean;
  cachedAt?: number;
}

async function lsGet<T>(path: string, params: Record<string, string>, ttl = 10_000): Promise<Loaded<T>> {
  const cacheKey = `ls:${path}?${JSON.stringify(params)}`;
  const fresh = cacheGet<Loaded<T>>(cacheKey);
  if (fresh.hit && fresh.value) return fresh.value;

  if (!API_KEY) return { data: (undefined as unknown) as T, stale: true };

  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  try {
    const res = await fetch(url.toString(), {
      headers: { "X-RapidAPI-Key": API_KEY, "X-RapidAPI-Host": HOST },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as T;
    const result: Loaded<T> = { data: json, stale: false, cachedAt: Date.now() };
    cacheSet(cacheKey, result, ttl);
    return result;
  } catch (err) {
    const stale = cacheGetStale<Loaded<T>>(cacheKey);
    if (stale.hit && stale.value) return stale.value;
    return { data: (undefined as unknown) as T, stale: true };
  }
}

/** Live matches with direct HLS server links. */
export async function getHlsLive(): Promise<Loaded<HlsMatch[]>> {
  const r = await lsGet<{ matches?: HlsMatch[] }>("/matches", { status: "live" }, 10_000);
  return { data: r.data?.matches ?? [], stale: r.stale, cachedAt: r.cachedAt };
}

/** Upcoming matches. */
export async function getHlsUpcoming(): Promise<Loaded<HlsMatch[]>> {
  const r = await lsGet<{ matches?: HlsMatch[] }>("/matches", { status: "upcoming" }, 30_000);
  return { data: r.data?.matches ?? [], stale: r.stale, cachedAt: r.cachedAt };
}

/** Find a match by team names and return its direct HLS servers. */
export async function findHlsStream(home: string, away: string): Promise<Loaded<HlsServer[]>> {
  const live = await getHlsLive();
  const pool = live.data;
  const qh = home.toLowerCase();
  const qa = away.toLowerCase();
  const found =
    pool.find((m) => m.home_team_name?.toLowerCase().includes(qh) && m.away_team_name?.toLowerCase().includes(qa)) ??
    pool.find((m) => m.home_team_name?.toLowerCase().includes(qa) && m.away_team_name?.toLowerCase().includes(qh));
  if (!found) return { data: [], stale: live.stale, cachedAt: live.cachedAt };
  const direct = (found.servers ?? []).filter((s) => s.url && /\.(m3u8|mpd|flv)/i.test(s.url));
  return { data: direct, stale: live.stale, cachedAt: live.cachedAt };
}
