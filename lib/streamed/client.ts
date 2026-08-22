// ─────────────────────────────────────────────────────────────
// Streamed API — server-side client (streamed.pk).
// Free, no authentication. Provides real match stream links
// (embedUrl / m3u8) — replaces the broken ZST /football/video.
//
// Docs: https://streamed.pk/docs
// ─────────────────────────────────────────────────────────────

import { cacheGet, cacheGetStale, cacheSet } from "@/lib/cache";

const BASE = "https://streamed.pk";

export interface StreamedMatch {
  id: string;
  title: string;
  category: string;
  date: number; // ms
  poster?: string;
  popular: boolean;
  teams?: {
    home?: { name: string; badge: string };
    away?: { name: string; badge: string };
  };
  sources: { source: string; id: string }[];
}

export interface StreamedStream {
  id: string;
  streamNo: number;
  language: string;
  hd: boolean;
  embedUrl: string;
  source: string;
}

export interface Loaded<T> {
  data: T;
  stale: boolean;
  cachedAt?: number;
}

async function sdGet<T>(path: string, ttl = 10_000): Promise<Loaded<T>> {
  const cacheKey = `streamed:${path}`;
  const fresh = cacheGet<Loaded<T>>(cacheKey);
  if (fresh.hit && fresh.value) return fresh.value;
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { Accept: "application/json" },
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

/** Live matches currently streaming. */
export async function getStreamedLive(): Promise<Loaded<StreamedMatch[]>> {
  const r = await sdGet<StreamedMatch[]>("/api/matches/live", 10_000);
  if (r.stale || !Array.isArray(r.data)) return { data: [], stale: r.stale };
  return { data: r.data, stale: r.stale, cachedAt: r.cachedAt };
}

/** Today's matches. */
export async function getStreamedToday(): Promise<Loaded<StreamedMatch[]>> {
  const r = await sdGet<StreamedMatch[]>("/api/matches/all-today", 30_000);
  if (r.stale || !Array.isArray(r.data)) return { data: [], stale: r.stale };
  return { data: r.data, stale: r.stale, cachedAt: r.cachedAt };
}

/** Football matches. */
export async function getStreamedFootball(): Promise<Loaded<StreamedMatch[]>> {
  const r = await sdGet<StreamedMatch[]>("/api/matches/football", 30_000);
  if (r.stale || !Array.isArray(r.data)) return { data: [], stale: r.stale };
  return { data: r.data, stale: r.stale, cachedAt: r.cachedAt };
}

/** Resolve actual stream links for a match source. */
export async function getStreamedStreams(source: string, id: string): Promise<Loaded<StreamedStream[]>> {
  const r = await sdGet<StreamedStream[]>(`/api/stream/${source}/${id}`, 20_000);
  if (r.stale || !Array.isArray(r.data)) return { data: [], stale: r.stale };
  return { data: r.data, stale: r.stale, cachedAt: r.cachedAt };
}

/** Find stream sources for a match by title (best-effort match). */
export function findMatchStream(matches: StreamedMatch[], query: string): StreamedMatch | null {
  if (!query) return null;
  const q = query.toLowerCase();
  return (
    matches.find((m) => m.title.toLowerCase().includes(q)) ??
    matches.find((m) => m.title.toLowerCase().split(/\s+/).some((w) => w.length > 3 && q.includes(w))) ??
    null
  );
}
