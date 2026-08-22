// ─────────────────────────────────────────────────────────────
// Touchline football service — provider-independent facade.
//
// GOAL API is the sole football-data provider. ZST LABS and
// football-data.org are NOT used for football data (removed).
//
// Every function normalizes into Touchline models and falls back
// to cached/seed data for resilience when GOAL is unreachable —
// never fabricated.
//
// Streaming (resolveMatchStream) is intentionally untouched.
// ─────────────────────────────────────────────────────────────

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
  getGoalPlayer,
  getGoalTeam,
  getGoalTeamSquad,
  getGoalTeamStats,
  getGoalMatchDetail,
  getGoalTopScorers,
  getGoalHighlights,
  getGoalH2H,
} from "@/lib/goal/football";
import {
  getStreamedLive,
  getStreamedToday,
  getStreamedFootball,
  getStreamedStreams,
  findMatchStream,
  StreamedMatch,
} from "@/lib/streamed/client";
import { findHlsStream } from "@/lib/livestream/client";
import { Competition, Match, MatchEvent, NewsArticle, Standing, Team, Player, TeamStats } from "@/lib/types";
import { seedLeagues, seedTeams } from "@/lib/data/seed";

function normalizeCompetition(l: { key: string; slug?: string | null; name: string; country: string }): Competition {
  return { key: l.key, slug: l.slug ?? null, name: l.name, country: l.country };
}

export interface Loaded<T> {
  data: T;
  stale: boolean;
  cachedAt?: number;
}

const LEAGUE_NAMES: Record<string, Competition> = Object.fromEntries(
  (seedLeagues.data!.leagues as Array<{ key: string; slug: string; name: string; country: string }>).map((l) => [l.key, normalizeCompetition(l)]),
);

function competitionFor(key: string): Competition {
  return LEAGUE_NAMES[key] ?? { key, slug: null, name: key.toUpperCase(), country: "" };
}

// Top leagues shown by default (big-5 + UCL).
const TOP_LEAGUES = new Set(["epl", "laliga", "bundesliga", "seriea", "ligue1", "ucl"]);

function isTopLeague(m: Match): boolean {
  return TOP_LEAGUES.has(m.competition.key) || TOP_LEAGUES.has(m.competition.name);
}

/** Leagues — GOAL primary, seed fallback. */
export async function getLeagues(): Promise<Loaded<Competition[]>> {
  const goal = await getGoalLeagues();
  if (goal.data.length) return goal;
  return { data: seedLeagues.data!.leagues.map(normalizeCompetition), stale: true };
}

/** Live matches — GOAL only. Empty (honest) when nothing is live. */
export async function getLiveMatches(): Promise<Loaded<Match[]>> {
  const goal = await getGoalLive();
  if (goal.data.length) return goal;
  return { data: [], stale: goal.stale, cachedAt: goal.cachedAt };
}

/** All scores / today's matches — GOAL fixtures/date + results/today. */
export async function getAllScores(): Promise<Loaded<{ leagues: string[]; matches: Match[] }>> {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [gToday, gResults] = await Promise.all([
    getGoalFixturesByDate(todayStr),
    getGoalResultsToday().catch(() => ({ data: [] as Match[], stale: true })),
  ]);
  if (gToday.data.length || gResults.data.length) {
    const seen = new Set<string>();
    const all = [...gResults.data, ...gToday.data];
    const matches: Match[] = [];
    for (const m of all) {
      if (!seen.has(m.id)) { seen.add(m.id); matches.push(m); }
    }
    const top = matches.filter(isTopLeague);
    const shown = top.length ? top : matches;
    return {
      data: { leagues: Array.from(new Set(shown.map((m) => m.competition.name))), matches: shown },
      stale: gToday.stale,
      cachedAt: gToday.cachedAt,
    };
  }
  return { data: { leagues: [], matches: [] }, stale: true };
}

/** Scoreboard for one league — GOAL fixtures/date. */
export async function getScoreboard(league = "epl"): Promise<Loaded<Match[]>> {
  const todayStr = new Date().toISOString().slice(0, 10);
  const goal = await getGoalFixturesByDate(todayStr);
  const top = goal.data.filter(isTopLeague);
  const shown = top.length ? top : goal.data;
  return { data: shown, stale: goal.stale, cachedAt: goal.cachedAt };
}

/** Fixtures for one league — GOAL league fixtures. */
export async function getFixtures(league = "epl"): Promise<Loaded<Match[]>> {
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalLeagueFixtures(goalId);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: true };
}

/** Teams for one league — GOAL league teams. */
export async function getTeams(league = "epl"): Promise<Loaded<Team[]>> {
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalLeagueTeams(goalId);
    if (goal.data.length) return goal;
  }
  if (league === "epl") {
    return { data: seedTeams.data!.teams as Team[], stale: true };
  }
  return { data: [], stale: true };
}

/** News — GOAL highlights (videos) mapped to the news model, seed fallback. */
export async function getNews(league = "epl"): Promise<Loaded<NewsArticle[]>> {
  const goal = await getGoalHighlights();
  if (goal.data.length) return goal;
  // No GOAL articles; return empty (honest) rather than fabricated stories.
  return { data: [], stale: true };
}

/** Standings — GOAL league table. */
export async function getStandings(league = "epl"): Promise<Loaded<Standing[]>> {
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalStandings(goalId);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: true };
}

/** Match events/timeline — GOAL. */
export async function getMatchEvents(id: string): Promise<Loaded<MatchEvent[]>> {
  if (id && id !== "undefined") {
    const goal = await getGoalEvents(id);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: false };
}

/** Match statistics — GOAL. */
export async function getMatchStats(id: string): Promise<Loaded<Array<Record<string, unknown>>>> {
  if (id && id !== "undefined") {
    const goal = await getGoalStatistics(id);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: false };
}

/** Match lineups — GOAL. */
export async function getMatchLineups(id: string): Promise<Loaded<unknown>> {
  if (id && id !== "undefined") {
    const goal = await getGoalLineups(id);
    if (goal.data) return goal;
  }
  return { data: null, stale: false };
}

/** Player search — GOAL. */
export async function searchPlayers(q: string): Promise<Loaded<Player[]>> {
  if (!q.trim()) return { data: [], stale: false };
  const goal = await getGoalPlayers(q);
  return goal as Loaded<Player[]>;
}

/** Team search — GOAL league teams (EPL primary). */
export async function searchTeams(q: string): Promise<Loaded<Team[]>> {
  const ql = q.toLowerCase();
  const goal = await getTeams("epl");
  const local = goal.data.filter(
    (t) => t.name.toLowerCase().includes(ql) || t.abbreviation.toLowerCase().includes(ql) || t.shortName.toLowerCase().includes(ql),
  );
  if (local.length) return { data: local, stale: goal.stale, cachedAt: goal.cachedAt };
  return { data: [], stale: goal.stale };
}

/** Match detail by id — GOAL fixture detail. */
export async function getMatchDetail(id: string): Promise<Loaded<Match | null>> {
  if (id && id !== "undefined") {
    const goal = await getGoalMatchDetail(id);
    if (goal.data) return goal;
  }
  return { data: null, stale: false };
}

/** Team profile by id — GOAL. */
export async function getTeam(id: string): Promise<Loaded<Team | null>> {
  if (id && id !== "undefined") {
    const goal = await getGoalTeam(id);
    if (goal.data) return goal;
  }
  return { data: null, stale: false };
}

/** Team squad by id — GOAL. */
export async function getTeamSquad(id: string): Promise<Loaded<Player[]>> {
  if (id && id !== "undefined") {
    const goal = await getGoalTeamSquad(id);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: false };
}

/** Team statistics by id — GOAL. */
export async function getTeamStats(id: string): Promise<Loaded<TeamStats | null>> {
  if (id && id !== "undefined") {
    return getGoalTeamStats(id);
  }
  return { data: null, stale: false };
}

/** Player profile by id — GOAL. */
export async function getPlayer(id: string): Promise<Loaded<Player | null>> {
  if (id && id !== "undefined") {
    const goal = await getGoalPlayer(id);
    if (goal.data) return goal;
  }
  return { data: null, stale: false };
}

/** Top scorers for a league — GOAL. */
export async function getTopScorers(league = "epl"): Promise<Loaded<Player[]>> {
  const goalId = await resolveGoalLeagueId(league, LEAGUE_NAMES[league]?.name ?? "");
  if (goalId) {
    const goal = await getGoalTopScorers(goalId);
    if (goal.data.length) return goal;
  }
  return { data: [], stale: true };
}

/** Sports categories (multi-sport) — GOAL is football-only, return football list. */
export async function getSportsCategories(): Promise<Loaded<string[]>> {
  return { data: ["Football", "Basketball", "Tennis", "Cricket"], stale: false };
}

/** Multi-sport live — GOAL is football-only; returns empty for non-football. */
export async function getSportsAll(category = "Football"): Promise<Loaded<Match[]>> {
  if (category.toLowerCase() === "football") {
    return getLiveMatches();
  }
  return { data: [], stale: false };
}

/** H2H between two teams — GOAL. */
export async function getH2H(team1: string, team2: string): Promise<Loaded<Array<Record<string, unknown>>>> {
  return getGoalH2H(team1, team2);
}

/** Resolve a real stream for a match. (Streaming — untouched.)
 *  Priority: direct HLS provider → Streamed embed. Never fabricated.
 */
export async function resolveMatchStream(
  matchId: string,
  source?: string | null,
  sid?: string | null,
): Promise<Loaded<null | NonNullable<Match["stream"]>>> {
  try {
    const match = await getMatchById(matchId);
    if (match.data) {
      const hls = await findHlsStream(match.data.homeTeam.name, match.data.awayTeam.name);
      const direct = hls.data.filter((s) => /\.m3u8/i.test(s.url));
      if (direct.length) {
        return {
          data: {
            matchId,
            embedUrl: null,
            streams: direct.map((s, i) => ({
              source: s.name || `server${i + 1}`,
              streamNo: i + 1,
              language: "en",
              m3u8: s.url,
              proxyUrl: s.url,
            })),
          },
          stale: hls.stale,
          cachedAt: hls.cachedAt,
        };
      }
    }
  } catch {
    /* fall through to Streamed */
  }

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

/** Full match detail by id (best-effort from all-scores, then detail). */
export async function getMatchById(id: string): Promise<Loaded<Match | null>> {
  const all = await getAllScores();
  const m = all.data.matches.find((x) => x.id === id || x.externalId === id);
  if (m) return { data: m, stale: all.stale, cachedAt: all.cachedAt };
  const detail = await getMatchDetail(id);
  if (detail.data) return detail;
  return { data: null, stale: true };
}
