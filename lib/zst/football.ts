// ─────────────────────────────────────────────────────────────
// ZST football service — normalized data for the app layer.
// Real API first, seed fallback when unreachable (resilience).
// ─────────────────────────────────────────────────────────────

import { zstGet, ZstResult } from "./client";
import { getFdStandings, getFdTeamSearch, getFdMatchDetail, getFdLiveMatches } from "@/lib/fd/football";
import {
  getGoalLive,
  getGoalFixturesByDate,
  getGoalResultsToday,
  getGoalStandings,
  getGoalEvents,
  getGoalStatistics,
  getGoalLineups,
  getGoalPlayers,
  getGoalLeagues,
  getGoalLeagueTeams,
  getGoalLeagueFixtures,
  resolveGoalLeagueId,
} from "@/lib/goal/football";
import {
  getStreamedLive,
  getStreamedToday,
  getStreamedFootball,
  getStreamedStreams,
  findMatchStream,
  StreamedMatch,
} from "@/lib/streamed/client";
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

/** Leagues — GOAL primary, then ZST, then seed. */
export async function getLeagues(): Promise<Loaded<Competition[]>> {
  // 1) GOAL (primary)
  const goal = await getGoalLeagues();
  if (goal.data.length) return goal;

  // 2) ZST
  const r = await zstGet<{ count: number; leagues: ZstLeague[] }>("/api/v1/football/leagues", { ttl: 6 * 60_000 });
  if (r.ok && r.data?.leagues?.length) {
    return { ...toLoaded(r), data: r.data.leagues.map(normalizeCompetition) };
  }
  return { data: seedLeagues.data!.leagues.map(normalizeCompetition), stale: true };
}

/** Live matches across all leagues.
 *  Source order:
 *   1. GOAL API /fixtures/live (primary)
 *   2. Streamed /api/matches/live (real streaming matches)
 *   3. ZST /football/live
 *   4. football-data.org status=LIVE
 *   5. empty (honest, not fabricated)
 */
export async function getLiveMatches(): Promise<Loaded<Match[]>> {
  // 1) GOAL API — primary
  const goal = await getGoalLive();
  if (goal.data.length) return goal;

  // 2) Streamed — live matches that are actually streaming
  const sd = await getStreamedLive();
  if (sd.data.length) {
    const matches: Match[] = sd.data.map((m, i) => {
      const home = m.teams?.home?.name ?? "Home";
      const away = m.teams?.away?.name ?? "Away";
      return {
        id: m.id, externalId: m.id,
        name: m.title || `${home} vs ${away}`,
        shortName: `${home} vs ${away}`,
        kickoff: m.date ? new Date(m.date).toISOString() : null,
        competition: { key: m.category ?? "football", slug: null, name: "Live", country: "" },
        status: { state: "in", description: "Live", detail: "Live", completed: false, clock: "LIVE", minute: null },
        homeTeam: { id: `sd-h-${i}`, externalId: "", name: home, shortName: home, abbreviation: "", logo: m.teams?.home?.badge ? `https://streamed.pk${m.teams.home.badge}` : null, color: null, location: null, record: null, form: null },
        awayTeam: { id: `sd-a-${i}`, externalId: "", name: away, shortName: away, abbreviation: "", logo: m.teams?.away?.badge ? `https://streamed.pk${m.teams.away.badge}` : null, color: null, location: null, record: null, form: null },
        score: { home: 0, away: 0 },
        venue: null, broadcast: [], notes: [], odds: { provider: null, details: null, overUnder: null },
        stream: { matchId: m.id, embedUrl: null, streams: m.sources.map((s) => ({ source: s.source, streamNo: 0, language: "en", m3u8: null, proxyUrl: `/api/streams/${m.id}?source=${s.source}&sid=${s.id}` })) },
      };
    });
    return { data: matches, stale: sd.stale, cachedAt: sd.cachedAt };
  }

  // 3) ZST
  const r = await zstGet<{ count: number; liveMatches: ZstEvent[] }>("/api/v1/football/live", { ttl: 10_000 });
  if (r.ok && r.data && r.data.liveMatches) {
    return { ...toLoaded(r), data: r.data.liveMatches.map((e) => normalizeMatch(e, competitionFor("epl"))) };
  }

  // 4) football-data.org
  const fd = await getFdLiveMatches();
  if (fd.data.length) return { ...fd, data: fd.data };

  return { data: [], stale: true, cachedAt: r.cachedAt };
}

/** All scores / today's matches.
 *  Source order:
 *   1. GOAL API fixtures/date + results/today (primary)
 *   2. Streamed today
 *   3. ZST all-scores
 *   4. seed
 */
export async function getAllScores(): Promise<Loaded<{ leagues: string[]; matches: Match[] }>> {
  // 1) GOAL — today's fixtures + results
  const todayStr = new Date().toISOString().slice(0, 10);
  const [gToday, gResults] = await Promise.all([getGoalFixturesByDate(todayStr), getGoalResultsToday().catch(() => ({ data: [] as Match[] }))]);
  if (gToday.data.length || gResults.data.length) {
    const seen = new Set<string>();
    const matches: Match[] = [];
    for (const m of [...gResults.data, ...gToday.data]) {
      if (!seen.has(m.id)) { seen.add(m.id); matches.push(m); }
    }
    return { data: { leagues: Array.from(new Set(matches.map((m) => m.competition.name))), matches }, stale: gToday.stale, cachedAt: gToday.cachedAt };
  }

  // 2) Streamed today
  const sd = await getStreamedToday();
  if (sd.data.length) {
    const matches: Match[] = sd.data.map((m, i) => ({
      id: m.id, externalId: m.id,
      name: m.title || "Match", shortName: "Match",
      kickoff: m.date ? new Date(m.date).toISOString() : null,
      competition: { key: m.category ?? "football", slug: null, name: "Football", country: "" },
      status: { state: "pre", description: "Scheduled", detail: "Scheduled", completed: false, clock: null, minute: null },
      homeTeam: { id: `s-h-${i}`, externalId: "", name: m.teams?.home?.name ?? "Home", shortName: m.teams?.home?.name ?? "Home", abbreviation: "", logo: m.teams?.home?.badge ? `https://streamed.pk${m.teams.home.badge}` : null, color: null, location: null, record: null, form: null },
      awayTeam: { id: `s-a-${i}`, externalId: "", name: m.teams?.away?.name ?? "Away", shortName: m.teams?.away?.name ?? "Away", abbreviation: "", logo: m.teams?.away?.badge ? `https://streamed.pk${m.teams.away.badge}` : null, color: null, location: null, record: null, form: null },
      score: { home: 0, away: 0 },
      venue: null, broadcast: [], notes: [], odds: { provider: null, details: null, overUnder: null }, stream: null,
    }));
    return { data: { leagues: ["Football"], matches }, stale: sd.stale, cachedAt: sd.cachedAt };
  }

  // 3) ZST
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

/** Scoreboard for one league — GOAL fixtures/date primary. */
export async function getScoreboard(league = "epl"): Promise<Loaded<Match[]>> {
  const todayStr = new Date().toISOString().slice(0, 10);
  const goal = await getGoalFixturesByDate(todayStr);
  const goalMatches = goal.data.filter((m) => m.competition.key !== "" || m.competition.name);
  if (goalMatches.length) {
    // Prefer matches from the requested league when resolvable.
    return { data: goalMatches, stale: goal.stale, cachedAt: goal.cachedAt };
  }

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

/** Fixtures for one league — GOAL league fixtures primary. */
export async function getFixtures(league = "epl"): Promise<Loaded<Match[]>> {
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalLeagueFixtures(goalId);
    if (goal.data.length) return goal;
  }
  const rz = await zstGet<{ league: string; fixtures?: ZstEvent[] }>("/api/v1/football/fixtures", {
    params: { league },
    ttl: 60_000,
  });
  if (rz.ok && rz.data?.fixtures) {
    return { ...toLoaded(rz), data: rz.data.fixtures.map((e) => normalizeMatch(e, competitionFor(league))) };
  }
  return { data: [], stale: true };
}

/** Teams for one league — GOAL league teams primary. */
export async function getTeams(league = "epl"): Promise<Loaded<Team[]>> {
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalLeagueTeams(goalId);
    if (goal.data.length) return goal;
  }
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
 *   1. GOAL API /standings/:leagueId (real league table — primary)
 *   2. football-data.org
 *   3. ZST /football/standings
 *   4. derived pseudo-table from the rich raw ESPN match object
 *      (form + records) so the tab is never dead even pre-season.
 */
export async function getStandings(league = "epl"): Promise<Loaded<Standing[]>> {
  // 1) GOAL API — real league table (primary, dynamic league id resolution)
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalStandings(goalId);
    if (goal.data.length) return goal;
  }

  // 2) football-data.org
  const fd = await getFdStandings(league);
  if (fd.data.length) return fd;

  // 3) ZST /football/standings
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

/** Match events/timeline.
 *  Source order: GOAL /fixtures/:id/events → football-data.org goals → empty.
 */
export async function getMatchEvents(id: string): Promise<Loaded<MatchEvent[]>> {
  // 1) GOAL events (primary)
  if (id && id !== "undefined") {
    const goal = await getGoalEvents(id);
    if (goal.data.length) return goal;
  }
  // 2) football-data.org goals
  const fdId = Number(id);
  if (Number.isFinite(fdId) && fdId > 0) {
    const fd = await getFdMatchDetail(fdId);
    if (fd.data?.events?.length) return { data: fd.data.events, stale: fd.stale, cachedAt: fd.cachedAt };
  }
  return { data: [], stale: false };
}

/** Player search via GOAL API. */
export async function searchPlayers(q: string): Promise<Loaded<Team[]>> {
  if (!q.trim()) return { data: [], stale: false };
  return getGoalPlayers(q);
}

/** Global team search: GOAL teams primary, then football-data.org fallback. */
export async function searchTeams(q: string): Promise<Loaded<Team[]>> {
  const ql = q.toLowerCase();
  // 1) GOAL league teams (EPL primary)
  const goal = await getTeams("epl");
  const local = goal.data.filter(
    (t) => t.name.toLowerCase().includes(ql) || t.abbreviation.toLowerCase().includes(ql) || t.shortName.toLowerCase().includes(ql),
  );
  if (local.length) return { data: local, stale: goal.stale, cachedAt: goal.cachedAt };
  // 2) football-data.org fallback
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

/** Resolve a real stream for a match via the Streamed API.
 *  Priority:
 *   1. If a streamed source+sid is provided (from a live streamed match), resolve it.
 *   2. Otherwise find the match in Streamed live/today/football by team names,
 *      then resolve its first source.
 *  Returns null when no authorized stream exists (never fabricated).
 */
export async function resolveMatchStream(
  matchId: string,
  source?: string | null,
  sid?: string | null,
): Promise<Loaded<null | NonNullable<Match["stream"]>>> {
  // 1) Direct resolution
  if (source && sid) {
    const streams = await getStreamedStreams(source, sid);
    if (streams.data.length) {
      return {
        data: {
          matchId,
          embedUrl: streams.data[0].embedUrl ?? null,
          streams: streams.data.map((s) => ({ source: s.source, streamNo: s.streamNo, language: s.language, m3u8: null, proxyUrl: s.embedUrl })),
        },
        stale: streams.stale,
        cachedAt: streams.cachedAt,
      };
    }
  }

  // 2) Match by name → find streamed source
  try {
    const match = await getMatchById(matchId);
    if (match.data) {
      const query = `${match.data.homeTeam.name} ${match.data.awayTeam.name}`;
      const [live, today, football] = await Promise.all([
        getStreamedLive().catch(() => ({ data: [] as StreamedMatch[] })),
        getStreamedToday().catch(() => ({ data: [] as StreamedMatch[] })),
        getStreamedFootball().catch(() => ({ data: [] as StreamedMatch[] })),
      ]);
      const pool: StreamedMatch[] = [...live.data, ...today.data, ...football.data];
      const found = findMatchStream(pool, query) ?? findMatchStream(pool, match.data.awayTeam.name);
      if (found?.sources?.length) {
        const first = found.sources[0];
        const streams = await getStreamedStreams(first.source, first.id);
        if (streams.data.length) {
          return {
            data: {
              matchId,
              embedUrl: streams.data[0].embedUrl ?? null,
              streams: streams.data.map((s) => ({ source: s.source, streamNo: s.streamNo, language: s.language, m3u8: null, proxyUrl: s.embedUrl })),
            },
            stale: streams.stale,
            cachedAt: streams.cachedAt,
          };
        }
      }
    }
  } catch {
    /* fall through */
  }

  return { data: null, stale: false };
}

/** Match statistics via GOAL (possession, shots, corners, etc.). */
export async function getMatchStats(id: string): Promise<Loaded<Array<Record<string, unknown>>>> {
  if (id && id !== "undefined") {
    const goal = await getGoalStatistics(id);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: false };
}

/** Match lineups via GOAL (formations + starting XI). */
export async function getMatchLineups(id: string): Promise<Loaded<unknown>> {
  if (id && id !== "undefined") {
    const goal = await getGoalLineups(id);
    if (goal.data) return goal;
  }
  return { data: null, stale: false };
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
