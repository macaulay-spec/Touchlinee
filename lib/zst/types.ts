// Raw response shapes from ZST LABS (ESPN-derived). Never sent to the client.

export interface ZstEnvelope<T> {
  status: boolean;
  statusCode: number;
  creator?: string;
  apiUrl?: string;
  data?: T;
  error?: string;
  message?: string;
}

export interface ZstCompetitor {
  id: string;
  team?: string;
  abbreviation?: string;
  logo?: string;
  score?: string;
  homeAway?: "home" | "away";
  winner?: boolean;
  record?: string | null;
}

export interface ZstStatus {
  state?: "pre" | "in" | "post";
  description?: string | null;
  detail?: string | null;
  completed?: boolean;
  clock?: string | null;
  period?: number;
}

export interface ZstEvent {
  id: string;
  name: string;
  shortName?: string;
  date?: string;
  status?: ZstStatus;
  competitors?: ZstCompetitor[];
  venue?: { name?: string | null; city?: string | null; country?: string | null } | null;
  broadcast?: string[];
  notes?: string[];
  odds?: { provider?: string | null; details?: string | null; overUnder?: number | null } | null;
}

export interface ZstLeagueGroup {
  leagueKey: string;
  league: string;
  country?: string;
  count?: number;
  events?: ZstEvent[];
}

export interface ZstTeam {
  id: string;
  name: string;
  shortName?: string;
  abbreviation?: string;
  logo?: string;
  color?: string;
  stadium?: string | null;
  location?: string | null;
}

export interface ZstLeague {
  key: string;
  slug?: string;
  name: string;
  country: string;
}

export interface ZstArticle {
  headline: string;
  description?: string;
  published?: string;
  lastModified?: string;
  images?: string[];
  url?: string;
  author?: string | null;
  premium?: boolean;
}
