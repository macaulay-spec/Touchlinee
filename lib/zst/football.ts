// ─────────────────────────────────────────────────────────────
// ZST football service — normalized data for the app layer.
// Real API first, seed fallback when unreachable (resilience).
// ─────────────────────────────────────────────────────────────

import { zstGet, ZstResult } from "./client";
import { ZstEnvelope, ZstEvent, ZstLeague, ZstTeam, ZstArticle, ZstLeagueGroup } from "./types";
import { normalizeArticle, normalizeCompetition, normalizeMatch, normalizeTeam } from "@/lib/normalize";
import { Competition, Match, NewsArticle, Team } from "@/lib/types";
import { seedAllScores, seedLeagues, seedNews, seedTeams } from "@/lib/data/seed";

export interface Loaded<T> {
  data: T;
  stale: boolean;
  cachedAt?: number;
}

function toLoaded<T>(r: ZstResult<T>): { data: T | null; stale: boolean; cachedAt?: number } {
  return { data: r.data ?? null, stale: r.stale, cachedAt: r.cachedAt };
}

const LEAGUE_NAMES: Record<string, Competition> = Object.fromEntries(
  (seedLeagues.data!.leagues as ZstLeague[]).map((l) => [l.key, normalizeCompetition(l)]),
);

function competitionFor(key: string): Competition {
  return LEAGUE_NAMES[key] ?? { key, slug: null, name: key.toUpperCase(), country: "" };
}

/** Leagues */
export async function getLeagues(): Promise<Loaded<Competition[]>> {
  const r = await zstGet<{ count: number; leagues: ZstLeague[] }>("/api/v1/football/leagues", { ttl: 6 * 60_000 });
  if (r.ok && r.data?.leagues?.length) {
    return { ...toLoaded(r), data: r.data.leagues.map(normalizeCompetition) };
  }
  return { data: seedLeagues.data!.leagues.map(normalizeCompetition), stale: true };
}

/** Live matches across all leagues */
export async function getLiveMatches(): Promise<Loaded<Match[]>> {
  const r = await zstGet<{ count: number; liveMatches: ZstEvent[] }>("/api/v1/football/live", { ttl: 10_000 });
  if (r.ok && r.data && r.data.liveMatches) {
    return { ...toLoaded(r), data: r.data.liveMatches.map((e) => normalizeMatch(e, competitionFor("epl"))) };
  }
  // Live is legitimately empty in off-window; fall back to nothing, not fake live.
  return { data: [], stale: r.ok === false ? true : false, cachedAt: r.cachedAt };
}

/** All scores across all leagues */
export async function getAllScores(): Promise<Loaded<{ leagues: string[]; matches: Match[] }>> {
  const r = await zstGet<{ leagues: number; data: ZstLeagueGroup[] }>("/api/v1/football/all-scores", { ttl: 30_000 });
  if (r.ok && r.data?.data?.length) {
    const leagues = Array.from(new Set(r.data.data.map((g) => g.leagueKey)));
    const matches = r.data.data.flatMap((g) =>
      (g.events ?? []).map((e) => normalizeMatch(e, competitionFor(g.leagueKey))),
    );
    return { ...toLoaded(r), data: { leagues, matches } };
  }
  const leagues = Array.from(new Set(seedAllScores.data!.data.map((g) => g.leagueKey)));
  const matches = seedAllScores.data!.data.flatMap((g) =>
    (g.events ?? []).map((e) => normalizeMatch(e, competitionFor(g.leagueKey))),
  );
  return { data: { leagues, matches }, stale: true };
}

/** Scoreboard for one league */
export async function getScoreboard(league = "epl"): Promise<Loaded<Match[]>> {
  const r = await zstGet<{ league: string; events?: ZstEvent[] }>("/api/v1/football/scoreboard", {
    params: { league },
    ttl: 20_000,
  });
  if (r.ok && r.data?.events) {
    return { ...toLoaded(r), data: r.data.events.map((e) => normalizeMatch(e, competitionFor(league))) };
  }
  // Seed fallback for epl only; others empty.
  if (league === "epl") {
    const g = seedAllScores.data!.data.find((d) => d.leagueKey === "epl");
    return { data: (g?.events ?? []).map((e) => normalizeMatch(e, competitionFor("epl"))), stale: true };
  }
  return { data: [], stale: true };
}

/** Fixtures for one league */
export async function getFixtures(league = "epl"): Promise<Loaded<Match[]>> {
  const r = await zstGet<{ league: string; fixtures?: ZstEvent[] }>("/api/v1/football/fixtures", {
    params: { league },
    ttl: 60_000,
  });
  if (r.ok && r.data?.fixtures) {
    return { ...toLoaded(r), data: r.data.fixtures.map((e) => normalizeMatch(e, competitionFor(league))) };
  }
  return { data: [], stale: true };
}

/** Teams for one league */
export async function getTeams(league = "epl"): Promise<Loaded<Team[]>> {
  const r = await zstGet<{ league: string; teams?: ZstTeam[] }>("/api/v1/football/teams", {
    params: { league },
    ttl: 60 * 60_000,
  });
  if (r.ok && r.data?.teams?.length) {
    return { ...toLoaded(r), data: r.data.teams.map(normalizeTeam) };
  }
  if (league === "epl") {
    return { data: seedTeams.data!.teams.map(normalizeTeam), stale: true };
  }
  return { data: [], stale: true };
}

/** News for one league */
export async function getNews(league = "epl"): Promise<Loaded<NewsArticle[]>> {
  const r = await zstGet<{ league: string; articles?: ZstArticle[] }>("/api/v1/football/news", {
    params: { league },
    ttl: 60_000,
  });
  if (r.ok && r.data?.articles?.length) {
    return {
      ...toLoaded(r),
      data: r.data.articles.map((a, i) => normalizeArticle(a, `${league}-${i}`)),
    };
  }
  const articles = (seedNews.data!.articles as ZstArticle[]).map((a, i) => normalizeArticle(a, `${league}-${i}`));
  return { data: articles, stale: true };
}

/** Stream (provider-dependent; returns null when unavailable). */
export async function getStream(matchId: string): Promise<Loaded<null | NonNullable<Match["stream"]>>> {
  const r = await zstGet<{ matchId: string; embedUrl?: string; streams?: Array<any> }>("/api/v1/football/video", {
    params: { matchId },
    ttl: 60_000,
  });
  if (!r.ok || !r.data) {
    // 502/none → no authorized stream. Never fabricate.
    return { data: null, stale: false };
  }
  const streams = (r.data.streams ?? [])
    .map((s) => ({
      source: s.source ?? "unknown",
      streamNo: s.streamNo ?? 0,
      language: s.language ?? "en",
      m3u8: s.m3u8 ?? null,
      proxyUrl: s.proxyUrl ?? null,
    }))
    .filter((s) => s.m3u8);
  if (!streams.length) return { data: null, stale: false };
  return {
    data: { matchId: r.data.matchId, embedUrl: r.data.embedUrl ?? null, streams },
    stale: false,
    cachedAt: r.cachedAt,
  };
}

/** Full match detail by id (best-effort from all-scores). */
export async function getMatchById(id: string): Promise<Loaded<Match | null>> {
  const all = await getAllScores();
  const m = all.data.matches.find((x) => x.id === id || x.externalId === id);
  if (m) return { data: m, stale: all.stale, cachedAt: all.cachedAt };
  // try scoreboard EPL
  const sb = await getScoreboard("epl");
  const m2 = sb.data.find((x) => x.id === id || x.externalId === id);
  return { data: m2 ?? null, stale: sb.stale, cachedAt: sb.cachedAt };
}
