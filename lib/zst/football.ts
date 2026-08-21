// ─────────────────────────────────────────────────────────────
// ZST football service — normalized data for the app layer.
// Real API first, seed fallback when unreachable (resilience).
// ─────────────────────────────────────────────────────────────

import { zstGet, ZstResult } from "./client";
import { getFdStandings, getFdTeamSearch, getFdMatchDetail, getFdLiveMatches } from "@/lib/fd/football";
import { ZstCompetitor, ZstEnvelope, ZstEvent, ZstLeague, ZstTeam, ZstArticle, ZstLeagueGroup } from "./types";
import { normalizeArticle, normalizeCompetition, normalizeMatch, normalizeTeam } from "@/lib/normalize";
import { Competition, Match, MatchEvent, NewsArticle, Standing, Team } from "@/lib/types";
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

/** Live matches across all leagues.
 *  Source order:
 *   1. ZST /football/live (authoritative once not rate-limited / has live data)
 *   2. football-data.org status=LIVE (fallback when ZST is 429 or empty)
 */
export async function getLiveMatches(): Promise<Loaded<Match[]>> {
  const r = await zstGet<{ count: number; liveMatches: ZstEvent[] }>("/api/v1/football/live", { ttl: 10_000 });

  // ZST healthy with live data → use it
  if (r.ok && r.data && r.data.liveMatches) {
    return { ...toLoaded(r), data: r.data.liveMatches.map((e) => normalizeMatch(e, competitionFor("epl"))) };
  }

  // ZST rate-limited / failed / empty → try football-data.org live
  const fd = await getFdLiveMatches();
  if (fd.data.length) {
    return { ...fd, data: fd.data };
  }

  // Nothing live anywhere → empty (honest), not fabricated.
  return { data: [], stale: r.ok === false, cachedAt: r.cachedAt };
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

/** Standings for one league.
 *  Source order:
 *   1. football-data.org (real league table — most reliable)
 *   2. ZST /football/standings (populates once a season produces results)
 *   3. derived pseudo-table from the rich raw ESPN match object
 *      (form + records) so the tab is never dead even pre-season.
 */
export async function getStandings(league = "epl"): Promise<Loaded<Standing[]>> {
  // 1) football-data.org — real table (primary, most reliable)
  const fd = await getFdStandings(league);
  if (fd.data.length) return fd;

  // 2) ZST /football/standings
  const r = await zstGet<{ league: string; standings?: Array<any> }>("/api/v1/football/standings", {
    params: { league },
    ttl: 5 * 60_000,
  });
  if (r.ok && r.data?.standings?.length) {
    const rows = r.data.standings.map((s, i) => ({
      position: s.rank ?? s.position ?? i + 1,
      team: { id: String(s.teamId ?? s.id ?? s.team ?? i), externalId: String(s.teamId ?? s.id ?? i), name: s.team ?? s.name ?? "Unknown", shortName: s.team ?? s.name ?? "Unknown", abbreviation: s.abbr ?? s.abbreviation ?? "", logo: s.logo ?? null, color: null, location: null, record: null, form: null },
      played: s.played ?? s.all?.played ?? s.games ?? 0,
      points: s.points ?? s.pts ?? 0,
    } as Standing));
    return { ...toLoaded(r), data: rows };
  }

  // 2) Fallback: derive from the raw ESPN scoreboard (form + records per team)
  const raw = await zstGet<{ events?: Array<{ competitors?: Array<any> }> }>(`/api/v1/sports/football/${league}/matches`, { ttl: 5 * 60_000 });
  if (raw.ok && raw.data?.events?.length) {
    const seen = new Map<string, Standing>();
    for (const ev of raw.data.events) {
      for (const c of ev.competitors ?? []) {
        const t = c.team ?? {};
        const rec = c.records?.find((x: any) => x.type === "total")?.summary;
        const id = String(t.id ?? c.id ?? seen.size);
        seen.set(id, {
          position: seen.size + 1,
          team: { id, externalId: id, name: t.displayName ?? t.name ?? "Unknown", shortName: t.shortDisplayName ?? t.name ?? "Unknown", abbreviation: t.abbreviation ?? "", logo: t.logo ?? null, color: t.color ?? null, location: t.location ?? null, record: rec ?? null, form: c.form ?? null },
          played: 0,
          points: 0,
        });
      }
    }
    return { data: Array.from(seen.values()), stale: raw.stale, cachedAt: raw.cachedAt };
  }

  return { data: [], stale: true };
}

/** Match events/timeline — tries football-data.org match goals when available. */
export async function getMatchEvents(id: string): Promise<Loaded<MatchEvent[]>> {
  const fdId = Number(id);
  if (Number.isFinite(fdId) && fdId > 0) {
    const fd = await getFdMatchDetail(fdId);
    if (fd.data?.events?.length) return { data: fd.data.events, stale: fd.stale, cachedAt: fd.cachedAt };
  }
  return { data: [], stale: false };
}

/** Global team search: ZST teams first, then football-data.org as fallback. */
export async function searchTeams(q: string): Promise<Loaded<Team[]>> {
  const zst = await getTeams("epl");
  const ql = q.toLowerCase();
  const local = zst.data.filter(
    (t) => t.name.toLowerCase().includes(ql) || t.abbreviation.toLowerCase().includes(ql) || t.shortName.toLowerCase().includes(ql),
  );
  if (local.length) return { data: local, stale: zst.stale, cachedAt: zst.cachedAt };
  return getFdTeamSearch(q);
}

/** Full rich detail for a match (raw ESPN object) — carries form, records,
 *  alternate colors, team links and richer broadcasts when available. */
export async function getMatchDetail(id: string, league = "epl"): Promise<Loaded<Match | null>> {
  const raw = await zstGet<{ events?: Array<ZstEvent & { competitors?: Array<any> }> }>(`/api/v1/sports/football/${league}/matches`, { ttl: 30_000 });
  const ev = raw.data?.events?.find((e) => e.id === id);
  if (!ev) return { data: null, stale: raw.stale, cachedAt: raw.cachedAt };

  const m = normalizeMatch(ev as ZstEvent, competitionFor(league));
  // Enrich home/away teams with richer metadata (form, records, colors)
  for (const c of ev.competitors ?? []) {
    const t = c.team ?? {};
    const rec = c.records?.find((x: any) => x.type === "total")?.summary ?? null;
    const team = c.homeAway === "home" ? m.homeTeam : m.awayTeam;
    team.record = rec ?? team.record;
    team.form = c.form ?? null;
    team.color = t.color ?? team.color;
    team.logo = t.logo ?? team.logo;
  }
  return { data: m, stale: raw.stale, cachedAt: raw.cachedAt };
}

/** Sports categories (multi-sport tabs). */
export async function getSportsCategories(): Promise<Loaded<string[]>> {
  const r = await zstGet<{ categories?: string[] }>("/api/v1/sports/categories", { ttl: 60 * 60_000 });
  if (r.ok && r.data?.categories?.length) return { ...toLoaded(r), data: r.data.categories };
  return { data: ["Soccer", "Basketball", "Tennis", "Cricket"], stale: true };
}

/** Sports /all — generic events for a sport category. */
export async function getSportsAll(category = "Soccer"): Promise<Loaded<Match[]>> {
  const r = await zstGet<{ events?: Array<ZstEvent & { teams?: Array<any> }> }>("/api/v1/sports/all", { params: { category }, ttl: 30_000 });
  if (!r.ok || !r.data?.events) return { data: [], stale: r.ok === false };
  const matches = r.data.events.map((e) => {
    const comps = (e.teams ?? []).map((t, i) => ({
      id: String(t.id ?? i),
      team: t.name ?? "Unknown",
      abbreviation: "",
      logo: null as unknown as string,
      score: String(t.score ?? 0),
      homeAway: (t.homeAway === "home" || (t.homeAway !== "away" && i === 0)) ? "home" : "away",
      winner: !!t.winner,
      record: null,
    }));
    return normalizeMatch({ ...e, competitors: comps as unknown as ZstCompetitor[] }, { key: category.toLowerCase(), slug: null, name: category, country: "" });
  });
  return { ...toLoaded(r), data: matches };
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
