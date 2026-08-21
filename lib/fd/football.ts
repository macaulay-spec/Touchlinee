// ─────────────────────────────────────────────────────────────
// football-data.org provider — fills gaps ZST does not expose
// (standings tables, team search, and some match depth/scorers).
// Fully decoupled from the UI (spec §15–16). Uses the shared
// normalized types where possible.
// ─────────────────────────────────────────────────────────────

import { fdGet, FdResult, FD_LEAGUE_CODES } from "./client";
import { Standing, Team, MatchEvent, Match, Competition } from "@/lib/types";

export interface FdStandingRow {
  position: number;
  team: { id: number; name: string; shortName: string; crest: string | null; tla: string };
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalDifference: number;
  form: string | null;
}

export interface FdScorer {
  minute: number;
  extraTime?: number | null;
  injuryTime?: number | null;
  type: string;
  team: { id: number; name: string } | null;
  scorer: { id: number; name: string } | null;
}

/** Get a real league table for a ZST league key. */
export async function getFdStandings(leagueKey: string): Promise<Loaded<Standing[]>> {
  const code = FD_LEAGUE_CODES[leagueKey];
  if (!code) return { data: [], stale: false };
  const r = await fdGet<{ standings?: Array<{ type: string; table?: FdStandingRow[] }> }>(
    `/competitions/${code}/standings`,
    { ttl: 10 * 60_000 },
  );
  const table = r.data?.standings?.find((s) => s.type === "TOTAL")?.table ?? r.data?.standings?.[0]?.table;
  if (!table?.length) return { data: [], stale: r.ok === false };
  const standings: Standing[] = table.map((row) => ({
    position: row.position,
    team: {
      id: String(row.team.id),
      externalId: String(row.team.id),
      name: row.team.shortName || row.team.name,
      shortName: row.team.shortName || row.team.name,
      abbreviation: row.team.tla || "",
      logo: row.team.crest,
      color: null,
      location: null,
      record: null,
      form: row.form ?? null,
    },
    played: row.playedGames,
    points: row.points,
  }));
  return { data: standings, stale: r.stale, cachedAt: r.cachedAt };
}

/** Search teams on football-data.org (used as a search fallback). */
export async function getFdTeamSearch(query: string): Promise<Loaded<Team[]>> {
  if (!query.trim()) return { data: [], stale: false };
  const r = await fdGet<{ teams?: Array<{ id: number; name: string; shortName?: string; tla?: string; crest?: string | null; area?: { name?: string } }> }>(
    `/teams`,
    { params: { search: query }, ttl: 60 * 60_000 },
  );
  const teams = (r.data?.teams ?? []).map((t) => ({
    id: String(t.id),
    externalId: String(t.id),
    name: t.shortName || t.name,
    shortName: t.shortName || t.name,
    abbreviation: t.tla || "",
    logo: t.crest ?? null,
    color: null,
    location: t.area?.name ?? null,
    record: null,
    form: null,
  }));
  return { data: teams, stale: r.stale, cachedAt: r.cachedAt };
}

/** Get match detail (scorers/goals → timeline) for a given football-data.org match id. */
export async function getFdMatchDetail(matchId: number): Promise<Loaded<{ events: MatchEvent[] } | null>> {
  const r = await fdGet<{ match?: { goals?: FdScorer[] } }>(`/matches/${matchId}`, { ttl: 60_000 });
  const goals = r.data?.match?.goals;
  if (!goals?.length) return { data: null, stale: r.ok === false };
  const events: MatchEvent[] = goals.map((g, i) => ({
    id: `${matchId}-${i}`,
    minute: g.minute,
    type: "goal",
    team: g.team?.name ?? null,
    player: g.scorer?.name ?? null,
    isOwnGoal: g.type === "OWN_GOAL",
    isPenalty: g.type === "PENALTY",
  }));
  return { data: { events }, stale: r.stale, cachedAt: r.cachedAt };
}

export interface Loaded<T> {
  data: T;
  stale: boolean;
  cachedAt?: number;
}

// ── Live matches fallback (used when ZST is rate-limited or empty) ──

interface FdLiveMatch {
  id: number;
  competition?: { name?: string; code?: string };
  utcDate?: string;
  status?: { short?: string; detail?: string };
  homeTeam?: { id?: number; name?: string; shortName?: string; crest?: string | null; tla?: string };
  awayTeam?: { id?: number; name?: string; shortName?: string; crest?: string | null; tla?: string };
  score?: { fullTime?: { home?: number; away?: number }; regularTime?: { home?: number; away?: number } };
  matchday?: number;
}

const FD_STATUS_TO_STATE: Record<string, "pre" | "in" | "post"> = {
  IN_PLAY: "in",
  PAUSED: "in",
  LIVE: "in",
  FT: "post",
  AET: "post",
  PEN: "post",
  AWARDED: "post",
  SCHEDULED: "pre",
  TIMED: "pre",
  CANCELLED: "pre",
  POSTPONED: "pre",
};

function fdCompetition(c?: FdLiveMatch["competition"]): Competition {
  return { key: (c?.code ?? "fd").toLowerCase(), slug: null, name: c?.name ?? "Football", country: "" };
}

function fdStatusToClock(short?: string, detail?: string): string | null {
  if (!short) return null;
  const m = /\d+\+?\d*/.exec(detail ?? "");
  return m ? `${m[0]}'` : short === "IN_PLAY" ? "1'" : null;
}

/** Live + in-progress matches from football-data.org (status=LIVE). */
export async function getFdLiveMatches(): Promise<Loaded<Match[]>> {
  const r = await fdGet<{ matches?: FdLiveMatch[] }>("/matches", { params: { status: "LIVE" }, ttl: 10_000 });
  const list = r.data?.matches ?? [];
  const matches: Match[] = list.map((m) => {
    const comp = fdCompetition(m.competition);
    const state = FD_STATUS_TO_STATE[m.status?.short ?? ""] ?? "in";
    const home = m.homeTeam ?? {};
    const away = m.awayTeam ?? {};
    const score = m.score?.fullTime ?? m.score?.regularTime ?? {};
    return {
      id: String(m.id),
      externalId: String(m.id),
      name: `${home.name ?? "Home"} vs ${away.name ?? "Away"}`,
      shortName: "",
      kickoff: m.utcDate ?? null,
      competition: comp,
      status: {
        state,
        description: m.status?.detail ?? m.status?.short ?? null,
        detail: m.status?.detail ?? null,
        completed: state === "post",
        clock: fdStatusToClock(m.status?.short, m.status?.detail),
        minute: null,
      },
      homeTeam: {
        id: String(home.id ?? ""), externalId: String(home.id ?? ""), name: home.shortName || home.name || "Home",
        shortName: home.shortName || home.name || "Home", abbreviation: home.tla ?? "", logo: home.crest ?? null,
        color: null, location: null, record: null, form: null,
      },
      awayTeam: {
        id: String(away.id ?? ""), externalId: String(away.id ?? ""), name: away.shortName || away.name || "Away",
        shortName: away.shortName || away.name || "Away", abbreviation: away.tla ?? "", logo: away.crest ?? null,
        color: null, location: null, record: null, form: null,
      },
      score: { home: score.home ?? 0, away: score.away ?? 0 },
      venue: null,
      broadcast: [],
      notes: [],
      odds: { provider: null, details: null, overUnder: null },
      stream: null,
    };
  });
  return { data: matches, stale: r.ok === false, cachedAt: r.cachedAt };
}
