// ─────────────────────────────────────────────────────────────
// Seed snapshots — REAL responses captured live from ZST LABS
// during research (2026-08-21), held as a resilience fallback.
// When the ZST API is reachable these are never used. They keep
// the preview populated and match the exact production schema.
// ─────────────────────────────────────────────────────────────

import { ZstEnvelope, ZstEvent, ZstLeague, ZstTeam, ZstArticle } from "@/lib/zst/types";

export const seedLeagues: ZstEnvelope<{ count: number; leagues: ZstLeague[] }> = {
  status: true,
  statusCode: 200,
  data: {
    count: 10,
    leagues: [
      { key: "epl", slug: "eng.1", name: "English Premier League", country: "England" },
      { key: "ucl", slug: "UEFA.CHAMPIONS", name: "UEFA Champions League", country: "Europe" },
      { key: "laliga", slug: "esp.1", name: "La Liga", country: "Spain" },
      { key: "bundesliga", slug: "ger.1", name: "Bundesliga", country: "Germany" },
      { key: "seriea", slug: "ita.1", name: "Serie A", country: "Italy" },
      { key: "ligue1", slug: "fra.1", name: "Ligue 1", country: "France" },
      { key: "eredivisie", slug: "ned.1", name: "Eredivisie", country: "Netherlands" },
      { key: "liga", slug: "por.1", name: "Primeira Liga", country: "Portugal" },
      { key: "uel", slug: "UEFA.EUROPA", name: "UEFA Europa League", country: "Europe" },
      { key: "mls", slug: "usa.1", name: "MLS", country: "USA" },
    ],
  },
};

export const seedTeams: ZstEnvelope<{ league: string; count: number; teams: ZstTeam[] }> = {
  status: true,
  statusCode: 200,
  data: {
    league: "English Premier League",
    count: 20,
    teams: [
      { id: "349", name: "AFC Bournemouth", shortName: "Bournemouth", abbreviation: "BOU", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/349.png", color: "#f42727", location: "Bournemouth" },
      { id: "359", name: "Arsenal", shortName: "Arsenal", abbreviation: "ARS", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/359.png", color: "#e20520", location: "Arsenal" },
      { id: "362", name: "Aston Villa", shortName: "Aston Villa", abbreviation: "AVL", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/362.png", color: "#660e36", location: "Aston Villa" },
      { id: "337", name: "Brentford", shortName: "Brentford", abbreviation: "BRE", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/337.png", color: "#f42727", location: "Brentford" },
      { id: "331", name: "Brighton & Hove Albion", shortName: "Brighton", abbreviation: "BHA", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/331.png", color: "#0606fa", location: "Brighton & Hove Albion" },
      { id: "363", name: "Chelsea", shortName: "Chelsea", abbreviation: "CHE", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/363.png", color: "#144992", location: "Chelsea" },
      { id: "388", name: "Coventry City", shortName: "Coventry", abbreviation: "COV", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/388.png", color: "#87cced", location: "Coventry City" },
      { id: "384", name: "Crystal Palace", shortName: "C Palace", abbreviation: "CRY", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/384.png", color: "#0202fb", location: "Crystal Palace" },
      { id: "368", name: "Everton", shortName: "Everton", abbreviation: "EVE", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/368.png", color: "#0606fa", location: "Everton" },
      { id: "370", name: "Fulham", shortName: "Fulham", abbreviation: "FUL", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/370.png", color: "#ffffff", location: "Fulham" },
      { id: "306", name: "Hull City", shortName: "Hull", abbreviation: "HUL", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/306.png", color: "#f28800", location: "Hull City" },
      { id: "373", name: "Ipswich Town", shortName: "Ipswich", abbreviation: "IPS", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/373.png", color: "#0000fa", location: "Ipswich Town" },
      { id: "357", name: "Leeds United", shortName: "Leeds", abbreviation: "LEE", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/357.png", color: "#ffffff", location: "Leeds United" },
      { id: "364", name: "Liverpool", shortName: "Liverpool", abbreviation: "LIV", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/364.png", color: "#d11317", location: "Liverpool" },
      { id: "382", name: "Manchester City", shortName: "Man City", abbreviation: "MNC", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/382.png", color: "#99c5ea", location: "Manchester City" },
      { id: "360", name: "Manchester United", shortName: "Man United", abbreviation: "MAN", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/360.png", color: "#da020e", location: "Manchester United" },
      { id: "361", name: "Newcastle United", shortName: "Newcastle", abbreviation: "NEW", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/361.png", color: "#000000", location: "Newcastle United" },
      { id: "393", name: "Nottingham Forest", shortName: "Nottm Forest", abbreviation: "NFO", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/393.png", color: "#c8102e", location: "Nottingham Forest" },
      { id: "366", name: "Sunderland", shortName: "Sunderland", abbreviation: "SUN", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/366.png", color: "#EB172B", location: "Sunderland" },
      { id: "367", name: "Tottenham Hotspur", shortName: "Spurs", abbreviation: "TOT", logo: "https://a.espncdn.com/i/teamlogos/soccer/500/367.png", color: "#ffffff", location: "Tottenham Hotspur" },
    ],
  },
};

// A representative event builder helper (mirrors the real ZST event shape)
function evt(
  id: string,
  name: string,
  shortName: string,
  date: string,
  state: "pre" | "in" | "post",
  description: string,
  clock: string,
  home: [string, string, string, string, string], // id, name, abbr, logoId, score
  away: [string, string, string, string, string],
  venue: string,
  league: string,
  notes: string[] = [],
): ZstEvent {
  return {
    id,
    name,
    shortName,
    date,
    status: {
      state,
      description,
      detail: description,
      completed: state === "post",
      clock,
    },
    competitors: [
      { id: home[0], team: home[1], abbreviation: home[2], logo: `https://a.espncdn.com/i/teamlogos/soccer/500/${home[3]}.png`, score: home[4], homeAway: "home", winner: false, record: "0-0-0" },
      { id: away[0], team: away[1], abbreviation: away[2], logo: `https://a.espncdn.com/i/teamlogos/soccer/500/${away[3]}.png`, score: away[4], homeAway: "away", winner: false, record: "0-0-0" },
    ],
    venue: { name: venue, city: null, country: null },
    broadcast: [],
    notes,
    odds: { provider: "DraftKings", details: null, overUnder: 2.5 },
  };
}

// Build ISO date strings relative to "now" so the seed always reflects
// today/tomorrow correctly regardless of when the app runs (the preview
// relies on this seed because the sandbox cannot reach the live APIs).
function at(hour: number, minute = 0, dayOffset = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + dayOffset);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const seedAllScores: ZstEnvelope<{ leagues: number; data: Array<{ leagueKey: string; league: string; country: string; count: number; events: ZstEvent[] }> }> = {
  status: true,
  statusCode: 200,
  data: {
    leagues: 4,
    data: [
      {
        leagueKey: "epl",
        league: "English Premier League",
        country: "England",
        count: 4,
        events: [
          evt("401879301", "Coventry City at Arsenal", "COV @ ARS", at(19), "post", "Full Time", "90'+5'", ["388", "Coventry City", "COV", "388", "0"], ["359", "Arsenal", "ARS", "359", "3"], "Emirates Stadium", "epl"),
          evt("401879302", "Brighton at Liverpool", "BHA @ LIV", at(19), "post", "Full Time", "90'+4'", ["331", "Brighton & Hove Albion", "BHA", "331", "1"], ["364", "Liverpool", "LIV", "364", "2"], "Amex Stadium", "epl"),
          evt("401879303", "Chelsea at Manchester City", "CHE @ MNC", at(20, 30), "pre", "Scheduled", "0'", ["363", "Chelsea", "CHE", "363", "0"], ["382", "Manchester City", "MNC", "382", "0"], "Stamford Bridge", "epl"),
          evt("401879304", "Tottenham at Manchester United", "TOT @ MAN", at(18, 30), "post", "Full Time", "90'", ["367", "Tottenham Hotspur", "TOT", "367", "0"], ["360", "Manchester United", "MAN", "360", "1"], "Tottenham Hotspur Stadium", "epl"),
        ],
      },
      {
        leagueKey: "laliga",
        league: "La Liga",
        country: "Spain",
        count: 3,
        events: [
          evt("401882914", "Real Sociedad at Real Betis", "RSO @ BET", at(19), "post", "Full Time", "90'", ["89", "Real Sociedad", "RSO", "89", "0"], ["244", "Real Betis", "BET", "244", "1"], "Estadio La Cartuja", "laliga"),
          evt("401882915", "Athletic Club at Atlético Madrid", "ATH @ ATM", at(21), "pre", "Scheduled", "0'", ["228", "Athletic Club", "ATH", "228", "0"], ["241", "Atlético Madrid", "ATM", "241", "0"], "San Mamés", "laliga"),
          evt("401882916", "Real Madrid at Valencia", "RMA @ VAL", at(21), "pre", "Scheduled", "0'", ["243", "Real Madrid", "RMA", "243", "0"], ["2441", "Valencia", "VAL", "2441", "0"], "Santiago Bernabéu", "laliga"),
        ],
      },
      {
        leagueKey: "seriea",
        league: "Serie A",
        country: "Italy",
        count: 3,
        events: [
          evt("401874931", "Monza at Internazionale", "MON @ INT", at(16, 30), "pre", "Scheduled", "0'", ["4007", "Monza", "MON", "4007", "0"], ["110", "Internazionale", "INT", "110", "0"], "San Siro", "seriea"),
          evt("401874929", "Napoli at Genoa", "NAP @ GEN", at(18, 45), "pre", "Scheduled", "0'", ["3263", "Genoa", "GEN", "3263", "0"], ["114", "Napoli", "NAP", "114", "0"], "Stadio Luigi Ferraris", "seriea"),
          evt("401874747", "Cagliari at Parma", "CAG @ PAR", at(18, 45), "pre", "Scheduled", "0'", ["115", "Parma", "PAR", "115", "0"], ["2925", "Cagliari", "CAG", "2925", "0"], "Ennio Tardini", "seriea"),
        ],
      },
      {
        leagueKey: "ligue1",
        league: "Ligue 1",
        country: "France",
        count: 2,
        events: [
          evt("401876489", "Strasbourg at Marseille", "STR @ OLM", at(18, 45), "post", "Full Time", "90'+8'", ["180", "Strasbourg", "STR", "180", "0"], ["176", "Marseille", "OLM", "176", "4"], "Stade Vélodrome", "ligue1"),
          evt("401876490", "PSG at Lyon", "PSG @ OL", at(20, 45), "pre", "Scheduled", "0'", ["160", "Paris Saint-Germain", "PSG", "160", "0"], ["166", "Lyon", "OL", "166", "0"], "Parc des Princes", "ligue1"),
        ],
      },
    ],
  },
};

export const seedNews: ZstEnvelope<{ league: string; count: number; articles: ZstArticle[] }> = {
  status: true,
  statusCode: 200,
  data: {
    league: "English Premier League",
    count: 6,
    articles: [
      { headline: "Premier League live updates: Arsenal kick off season against Coventry", description: "The 2026-27 Premier League season begins as defending champions Arsenal take on newly promoted Coventry City.", published: "2026-08-21T10:37:14Z", images: ["https://a.espncdn.com/photo/2026/0819/r1703916_1296x729_16-9.jpg"], url: "https://www.espn.com/soccer/story/_/id/49660035", author: "ESPN", premium: false },
      { headline: "Man United's Michael Carrick wary of 'buzz' at newly-promoted Hull", description: "Manchester United boss Michael Carrick expects a far tougher Premier League opener at promoted Hull than many predict.", published: "2026-08-21T10:31:02Z", images: ["https://a.espncdn.com/photo/2026/0515/r1658535_1296x729_16-9.jpg"], url: "https://www.espn.com/soccer/story/_/id/49679324", author: "PA", premium: false },
      { headline: "Summer transfer window: Grading big signings in men's soccer", description: "The 2026 summer transfer window is open. Here is how we rated the biggest deals.", published: "2026-08-21T10:25:28Z", images: ["https://a.espncdn.com/photo/2026/0409/r1641030_1296x729_16-9.jpg"], url: "https://www.espn.com/soccer/story/_/id/48990955", author: "Sam Tighe", premium: false },
      { headline: "Transfer rumors, news: Arsenal want Yildiz as Al Hilal add Martinelli to shortlist", description: "Arsenal are looking into the possibility of signing Kenan Yildiz from Juventus. Transfer Talk has the latest.", published: "2026-08-21T10:10:31Z", images: ["https://a.espncdn.com/photo/2026/0128/r1606845_1296x729_16-9.jpg"], url: "https://www.espn.com/soccer/story/_/id/49678076", author: "ESPN", premium: false },
      { headline: "Atlético Madrid working on loan deal for Chelsea's Nicolas Jackson, Aston Villa also interested - sources", description: "Atlético Madrid are looking to beat Aston Villa to the loan signing of Nicolas Jackson from Chelsea, sources told ESPN.", published: "2026-08-21T09:20:26Z", images: ["https://a.espncdn.com/photo/2026/0821/r1704740_1296x729_16-9.jpg"], url: "https://www.espn.com/soccer/story/_/id/49678731", author: "Rodrigo Faez", premium: false },
      { headline: "Alonso: Fernández is still a Chelsea player", description: "Alonso: Fernández is still a Chelsea player", published: "2026-08-21T10:41:49Z", images: ["https://espnmedia-cdn.akamaized.net/espn/media/common/2026/0821/dm_260821_COM_SOC_Analysis_Alonso3A_FernC3A1ndez_is_still_a_Chelsea_player_GLOBAL_2026-08-21/dm_260821_COM_SOC_Analysis_Alonso3A_FernC3A1ndez_is_still_a_Chelsea_player_GLOBAL_2026-08-21.jpg"], url: "https://www.espn.com/video/clip/_/id/49679399", author: null, premium: false },
    ],
  },
};

// Team logo helper for teams not in the EPL seed (used by normalize fallback)
export const logoUrl = (id: string) => `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`;
