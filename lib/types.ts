// ─────────────────────────────────────────────────────────────
// Touchline — internal normalized data model
// ZST responses are NEVER sent raw to the frontend; everything
// is normalized into these types (spec §20).
// ─────────────────────────────────────────────────────────────

export type MatchStatusState = "pre" | "in" | "post";

export interface Venue {
  name: string | null;
  city: string | null;
  country: string | null;
}

export interface Team {
  id: string;
  externalId: string;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string | null;
  color: string | null;
  location: string | null;
  record: string | null;
  form?: string | null;
}

export interface Competition {
  key: string;
  slug: string | null;
  name: string;
  country: string;
}

export interface MatchStatus {
  state: MatchStatusState;
  description: string | null;
  detail: string | null;
  completed: boolean;
  clock: string | null;
  minute: number | null;
}

export interface Match {
  id: string;
  externalId: string;
  name: string;
  shortName: string;
  kickoff: string | null; // ISO
  competition: Competition;
  status: MatchStatus;
  homeTeam: Team;
  awayTeam: Team;
  score: { home: number; away: number };
  venue: Venue | null;
  broadcast: string[];
  notes: string[];
  odds: { provider: string | null; details: string | null; overUnder: number | null };
  stream?: Stream | null;
}

export interface Stream {
  matchId: string;
  embedUrl: string | null;
  streams: Array<{
    source: string;
    streamNo: number;
    language: string;
    m3u8: string | null;
    proxyUrl: string | null;
  }>;
}

export interface NewsArticle {
  id: string;
  headline: string;
  description: string;
  published: string;
  url: string;
  author: string | null;
  images: string[];
  premium: boolean;
}

export interface Standing {
  position: number;
  team: Team;
  played: number;
  points: number;
}

export interface MatchEvent {
  id: string;
  minute: number;
  type: "goal" | "card" | "subst" | "var";
  team: string | null;
  player: string | null;
  isOwnGoal?: boolean;
  isPenalty?: boolean;
  cardType?: "yellow" | "red";
  substIn?: string | null;
  substOut?: string | null;
}

export interface ApiEnvelope<T> {
  status: boolean;
  statusCode: number;
  data: T;
  cachedAt?: number;
  stale?: boolean;
  source?: string;
}

// ── Player / stats models ────────────────────────────────────
export interface PlayerStats {
  appearances?: number;
  goals?: number;
  assists?: number;
  yellowCards?: number;
  redCards?: number;
  minutes?: number;
  rating?: number | null;
}

export interface Player {
  id: string;
  externalId: string;
  name: string;
  photo: string | null;
  logo: string | null; // alias used by search UI
  nationality: string | null;
  age: number | null;
  position: string | null;
  currentTeam: { id: string; name: string } | null;
  location: string | null; // team name (search UI)
  stats?: PlayerStats;
}

export interface TeamStats {
  played?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  goalsFor?: number;
  goalsAgainst?: number;
  goalDifference?: number;
  points?: number;
}

export interface MatchStats {
  possession?: { home: number | null; away: number | null };
  shots?: { home: number | null; away: number | null };
  shotsOnTarget?: { home: number | null; away: number | null };
  corners?: { home: number | null; away: number | null };
  fouls?: { home: number | null; away: number | null };
  offsides?: { home: number | null; away: number | null };
  xG?: { home: number | null; away: number | null };
  raw?: Array<Record<string, unknown>>;
}

export interface LineupPlayer {
  number?: string | number | null;
  name: string;
  position?: string | null;
  starter: boolean;
}

export interface Lineup {
  team: Team;
  formation: string | null;
  players: LineupPlayer[];
  bench: LineupPlayer[];
}

export interface SearchResult {
  teams: Team[];
  players: Player[];
  matches: Match[];
  competitions: Competition[];
  news: NewsArticle[];
}
