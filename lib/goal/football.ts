// ─────────────────────────────────────────────────────────────
// GOAL API football providers — normalized for the app layer.
// Fills the gaps ZST did not expose (live, standings, lineups,
// match statistics, events/timeline, player search).
// Decoupled from the UI (spec §15–16).
// ─────────────────────────────────────────────────────────────

import { goalGet, GoalResult } from "./client";
import { Match, Standing, Team, MatchEvent, Competition } from "@/lib/types";

export interface Loaded<T> {
  data: T;
  stale: boolean;
  cachedAt?: number;
}

// ── Defensive GOAL API shapes (docs-based) ──
interface GoalTeamRef {
  id?: number | string;
  name?: string;
  shortName?: string;
  logo?: string | null;
  badge?: string | null;
}
interface GoalFixture {
  id?: number | string;
  fixtureId?: number | string;
  matchDate?: string;
  matchTime?: string;
  kickoffUtc?: string;
  status?: string;
  matchStatus?: string;
  homeTeam?: GoalTeamRef;
  awayTeam?: GoalTeamRef;
  homeScore?: number;
  awayScore?: number;
  minute?: number | string;
  leagueId?: number | string;
  leagueName?: string;
  venue?: string;
  [k: string]: unknown;
}
interface GoalStandingRow {
  rank?: number | string;
  position?: number | string;
  team?: GoalTeamRef;
  teamId?: number | string;
  teamName?: string;
  points?: number | string;
  played?: number | string;
  all?: { played?: number; win?: number; draw?: number; lose?: number; goals?: { for?: number; against?: number } };
  form?: string;
  [k: string]: unknown;
}
interface GoalEvent {
  id?: number | string;
  type?: string;
  detail?: string;
  minute?: number | string;
  extraTime?: number | string;
  team?: GoalTeamRef;
  teamName?: string;
  player?: { name?: string; id?: number | string };
  playerName?: string;
  assist?: { name?: string } | null;
  [k: string]: unknown;
}

const LIVE_STATES = new Set(["LIVE", "IN_PLAY", "1H", "2H", "HT", "ET", "PEN", "1", "2", "3", "4"]);

function fi(f: GoalFixture, index: number): Match {
  const home = f.homeTeam ?? {};
  const away = f.awayTeam ?? {};
  const statusStr = String(f.status ?? f.matchStatus ?? "").toUpperCase();
  const isLive = LIVE_STATES.has(statusStr) || statusStr.startsWith("LIVE");
  const isPost = /FT|AET|PEN|FT_PEN|CANC|POSTP|FULL_TIME|FINISHED/.test(statusStr);
  const id = String(f.id ?? f.fixtureId ?? index);
  const comp: Competition = {
    key: String(f.leagueId ?? "goal"),
    slug: null,
    name: (f.leagueName as string) || "Football",
    country: "",
  };
  return {
    id,
    externalId: id,
    name: `${home.name ?? "Home"} vs ${away.name ?? "Away"}`,
    shortName: `${home.shortName ?? home.name ?? "H"} vs ${away.shortName ?? away.name ?? "A"}`,
    kickoff: f.kickoffUtc ?? null,
    competition: comp,
    status: {
      state: isPost ? "post" : isLive ? "in" : "pre",
      description: String(f.status ?? ""),
      detail: String(f.status ?? ""),
      completed: isPost,
      clock: isLive ? `${f.minute ?? ""}'` : null,
      minute: f.minute != null ? Number(f.minute) : null,
    },
    homeTeam: gteam(home, "Home"),
    awayTeam: gteam(away, "Away"),
    score: { home: Number(f.homeScore ?? 0), away: Number(f.awayScore ?? 0) },
    venue: f.venue ? { name: String(f.venue), city: null, country: null } : null,
    broadcast: [],
    notes: [],
    odds: { provider: null, details: null, overUnder: null },
    stream: null,
  };
}

function gteam(t: GoalTeamRef, fallback: string): Team {
  return {
    id: String(t.id ?? fallback),
    externalId: String(t.id ?? fallback),
    name: t.name ?? fallback,
    shortName: t.shortName ?? t.name ?? fallback,
    abbreviation: "",
    logo: t.logo ?? t.badge ?? null,
    color: null,
    location: null,
    record: null,
    form: null,
  };
}

function arr(data: unknown): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    // some endpoints wrap in { fixtures: [...] } or { matches: [...] }
    const o = data as Record<string, unknown>;
    for (const k of ["fixtures", "matches", "events", "results", "standings", "items"]) {
      if (Array.isArray(o[k])) return o[k];
    }
  }
  return [];
}

// ── Leagues / teams / fixtures ──

interface GoalLeague {
  id?: number | string;
  leagueId?: number | string;
  name?: string;
  country?: string;
  countryName?: string;
  [k: string]: unknown;
}

/** All leagues from GOAL (used to resolve league ids by name dynamically). */
export async function getGoalLeagues(): Promise<Loaded<Competition[]>> {
  const r = await goalGet<unknown>("/leagues", { ttl: 6 * 60 * 60_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const list = arr(r.data) as GoalLeague[];
  const comps: Competition[] = list.map((l, i) => ({
    key: String(l.id ?? l.leagueId ?? i),
    slug: null,
    name: l.name ?? `League ${i}`,
    country: l.countryName ?? l.country ?? "",
  }));
  return { data: comps, stale: r.stale, cachedAt: r.cachedAt };
}

/** Resolve a GOAL league id for a known league by name. */
export async function resolveGoalLeagueId(leagueKey: string, knownName: string): Promise<string | null> {
  const known = KNOWN_LEAGUE_NAMES[leagueKey] ?? knownName;
  const leagues = await getGoalLeagues();
  const found = leagues.data.find((c) => c.name.toLowerCase().includes(known.toLowerCase()));
  return found?.key ?? null;
}

const KNOWN_LEAGUE_NAMES: Record<string, string> = {
  epl: "Premier League",
  laliga: "La Liga",
  bundesliga: "Bundesliga",
  seriea: "Serie A",
  ligue1: "Ligue 1",
  ucl: "Champions League",
  uel: "Europa League",
  eredivisie: "Eredivisie",
  liga: "Primeira",
  mls: "MLS",
};

/** Teams in a league via GOAL (/leagues/:id/teams). */
export async function getGoalLeagueTeams(leagueId: number | string): Promise<Loaded<Team[]>> {
  const r = await goalGet<unknown>(`/leagues/${leagueId}/teams`, { ttl: 60 * 60_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const list = arr(r.data) as GoalTeamRef[];
  const teams: Team[] = list.map((t, i) => ({
    id: String(t.id ?? i),
    externalId: String(t.id ?? i),
    name: t.name ?? "Unknown",
    shortName: t.shortName ?? t.name ?? "Unknown",
    abbreviation: "",
    logo: t.logo ?? t.badge ?? null,
    color: null,
    location: null,
    record: null,
    form: null,
  }));
  return { data: teams, stale: r.stale, cachedAt: r.cachedAt };
}

/** Fixtures for a league via GOAL (/leagues/:id/fixtures). */
export async function getGoalLeagueFixtures(leagueId: number | string): Promise<Loaded<Match[]>> {
  const r = await goalGet<unknown>(`/leagues/${leagueId}/fixtures`, { ttl: 60_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const list = arr(r.data);
  return { data: list.map((f, i) => fi(f as GoalFixture, i)), stale: r.stale, cachedAt: r.cachedAt };
}

/** Live matches */
export async function getGoalLive(): Promise<Loaded<Match[]>> {
  const r = await goalGet<unknown>("/fixtures/live", { ttl: 10_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const list = arr(r.data);
  const live = list
    .map((f, i) => fi(f as GoalFixture, i))
    .filter((m) => m.status.state === "in");
  return { data: live, stale: r.stale, cachedAt: r.cachedAt };
}

/** Fixtures for a date (YYYY-MM-DD). */
export async function getGoalFixturesByDate(date: string): Promise<Loaded<Match[]>> {
  const r = await goalGet<unknown>(`/fixtures/date/${date}`, { ttl: 30_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  return { data: arr(r.data).map((f, i) => fi(f as GoalFixture, i)), stale: r.stale, cachedAt: r.cachedAt };
}

/** Results for today. */
export async function getGoalResultsToday(): Promise<Loaded<Match[]>> {
  const r = await goalGet<unknown>("/results/today", { ttl: 30_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  return { data: arr(r.data).map((f, i) => fi(f as GoalFixture, i)), stale: r.stale, cachedAt: r.cachedAt };
}

/** League standings by GOAL league id. */
export async function getGoalStandings(leagueId: number | string): Promise<Loaded<Standing[]>> {
  const r = await goalGet<unknown>(`/standings/${leagueId}`, { ttl: 10 * 60_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const rows = arr(r.data) as GoalStandingRow[];
  if (!rows.length) return { data: [], stale: false };
  const standings: Standing[] = rows.map((row, i) => {
    const team = row.team ?? {};
    const id = String(team.id ?? row.teamId ?? i);
    return {
      position: Number(row.rank ?? row.position ?? i + 1),
      team: {
        id,
        externalId: id,
        name: team.name ?? row.teamName ?? "Unknown",
        shortName: team.shortName ?? team.name ?? row.teamName ?? "Unknown",
        abbreviation: "",
        logo: team.logo ?? team.badge ?? null,
        color: null,
        location: null,
        record: null,
        form: row.form ?? null,
      },
      played: Number(row.played ?? row.all?.played ?? 0),
      points: Number(row.points ?? 0),
    };
  });
  return { data: standings, stale: r.stale, cachedAt: r.cachedAt };
}

/** Match events (timeline) by fixture id. */
export async function getGoalEvents(fixtureId: number | string): Promise<Loaded<MatchEvent[]>> {
  const r = await goalGet<unknown>(`/fixtures/${fixtureId}/events`, { ttl: 20_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const events = arr(r.data) as GoalEvent[];
  const mapped: MatchEvent[] = events.map((e, i) => {
    const typeStr = String(e.type ?? "").toLowerCase();
    let type: MatchEvent["type"] = "var";
    if (typeStr.includes("goal")) type = "goal";
    else if (typeStr.includes("card") || typeStr.includes("yellow") || typeStr.includes("red")) type = "card";
    else if (typeStr.includes("subst")) type = "subst";
    return {
      id: String(e.id ?? `${fixtureId}-${i}`),
      minute: Number(e.minute ?? 0),
      type,
      team: e.team?.name ?? e.teamName ?? null,
      player: e.player?.name ?? e.playerName ?? null,
      isOwnGoal: String(e.detail ?? "").toLowerCase().includes("own goal"),
      isPenalty: String(e.detail ?? "").toLowerCase().includes("penalty"),
      cardType: String(e.detail ?? "").toLowerCase().includes("red") ? "red" : String(e.detail ?? "").toLowerCase().includes("yellow") ? "yellow" : undefined,
      substIn: null,
      substOut: null,
    };
  });
  return { data: mapped, stale: r.stale, cachedAt: r.cachedAt };
}

/** Match statistics by fixture id → returns raw stat list. */
export async function getGoalStatistics(fixtureId: number | string): Promise<Loaded<Array<Record<string, unknown>>>> {
  const r = await goalGet<unknown>(`/fixtures/${fixtureId}/statistics`, { ttl: 20_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  return { data: arr(r.data) as Array<Record<string, unknown>>, stale: r.stale, cachedAt: r.cachedAt };
}

/** Match lineups by fixture id → raw payload. */
export async function getGoalLineups(fixtureId: number | string): Promise<Loaded<unknown>> {
  const r = await goalGet<unknown>(`/fixtures/${fixtureId}/lineups`, { ttl: 20_000 });
  if (!r.ok) return { data: null, stale: r.ok === false };
  return { data: r.data, stale: r.stale, cachedAt: r.cachedAt };
}

/** Player search by name. */
export async function getGoalPlayers(query: string): Promise<Loaded<Team[]>> {
  const r = await goalGet<unknown>("/players/search", { params: { q: query }, ttl: 60 * 60_000 });
  if (!r.ok) return { data: [], stale: r.ok === false };
  const list = arr(r.data) as Array<{ id?: number | string; name?: string; team?: GoalTeamRef; photo?: string }>;
  const teams: Team[] = list.map((p, i) => ({
    id: String(p.id ?? i),
    externalId: String(p.id ?? i),
    name: p.name ?? "Player",
    shortName: p.name ?? "Player",
    abbreviation: "",
    logo: p.photo ?? null,
    color: null,
    location: p.team?.name ?? null,
    record: null,
    form: null,
  }));
  return { data: teams, stale: r.stale, cachedAt: r.cachedAt };
}
