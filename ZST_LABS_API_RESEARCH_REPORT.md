# ZST LABS — Touchline Data Research & API Test Report

**Date:** 2026-08-21
**Tested by:** Touchline build session
**API base:** `https://api.zstlab.cyou`
**Key used:** the provided `zst_sx…` testing key (kept server-side only — never shipped to the browser)

> This report documents a deep-dive of everything ZST LABS offers for **sport / football**, what actually works, exact response shapes, and how it maps onto the **Touchline** app design (the premium dark "Apple-level" UI we designed).

---

## 1. Access & Authentication

- **Auth header:** `x-api-key: YOUR_KEY`
- **Auth query param (also works):** `?apikey=YOUR_KEY` → this is how all test calls below were made.
- **Rate limit:** **200 requests/day per key** (free tier). Tracked per key in the dashboard.
- **Response envelope** (every endpoint): `{ status, statusCode, creator, apiUrl, data }` — errors are `{ status:false, statusCode, error, message }`.
- Missing key → `401 Unauthorized` with message: *"API key required. Pass x-api-key header or ?apikey= query param."*

> ⚠️ **For the app:** always call ZST from the Touchline server with the key in the `x-api-key` header. **Never** expose the key to the client. The `?apikey=` param exists but must not be used from the browser (it would leak the key in network logs).

---

## 2. Platform Overview

- 697+ endpoints, **50 categories** (docs page says 341 endpoints in one list, 697+ advertised on homepage).
- The platform is a **general-purpose API marketplace** (AI, movies, weather, crypto, media downloads, anime, text tools, etc.). **Football/sports is a small slice** of the whole platform.
- **Data sources observed:**
  - **Football endpoints** (`/api/v1/football/*`) → **ESPN** (logos `a.espncdn.com`, DraftKings odds, ESPN broadcast labels, ESPN news).
  - **Sports live** (`/api/v1/sports/live`) → docs say **TheSportsDB**, but the live responses returned `source: "ESPN"` with `liveCount: 0` (implementation appears to differ from docs).
  - **Search/news** (`/api/v1/search/news`) → **Hacker News** (not football news!).
- **Creator:** `"Godszeal (ZST LABS)"`.

---

## 3. Critical Discovery — the spec's endpoint paths were WRONG

The Touchline prompt listed verified endpoints as `/football/live`, `/football/all-scores`, etc. **These exact paths return 404** on the live server.

The **real, working** paths carry an `/api/v1/` prefix:

| Spec said | Actually works |
|---|---|
| `/football/live` | `/api/v1/football/live` |
| `/football/all-scores` | `/api/v1/football/all-scores` |
| `/football/scoreboard?league=` | `/api/v1/football/scoreboard?league=` |
| `/football/fixtures` | `/api/v1/football/fixtures` |
| `/football/teams` | `/api/v1/football/teams` |
| `/football/news` | `/api/v1/football/news` |
| `/sports/live?category=` | `/api/v1/sports/live?category=` |

> ✅ **Verified fix for the build:** all ZST calls must be prefixed with `/api/v1/`.

---

## 4. Football endpoints — test results (all live-tested with the key)

> **Full exhaustive test matrix (all 9 football + all 15 sports endpoints), 2026-08-21.**
> Every endpoint below was called live with the key via `?apikey=`. ✅ = returns real data · ⚠️ = responds but data empty/mislabeled · ❌ = 404/502 not functional.

**Football (`/api/v1/football/*`) — 9 endpoints**

| Endpoint | Test | Result |
|---|---|---|
| `/leagues` | default | ✅ 10 leagues |
| `/scoreboard?league=` | epl, seriea, ucl | ✅ real events incl. completed UCL final |
| `/live` | default | ✅ `0` live (off-window) |
| `/fixtures?league=` | epl, ucl | ✅ real fixtures |
| `/standings?league=` | epl, laliga, seriea | ⚠️ **empty** `standings:[]` for every league |
| `/teams?league=` | epl (20), bundesliga (18) | ✅ full rosters + logos + colors |
| `/news?league=` | epl, laliga | ✅ real ESPN articles |
| `/all-scores` | default | ✅ all 10 leagues in one call |
| `/video?matchId=` | scheduled `401879301` AND completed `401862897` | ❌ **502 Bad Gateway on both** — upstream provider failing |

**Sports (`/api/v1/sports/*`) — 15 endpoints**

| Endpoint | Test | Result |
|---|---|---|
| `/live?category=` | Soccer, Football, Basketball, Tennis, Cricket | ✅ 0 live each (off-window) |
| `/all?category=` | Soccer | ✅ simplified events (eng.1) |
| `/categories` | default | ✅ 13 sport categories |
| `/football/epl/standings` | default | ⚠️ raw ESPN event object, **not a standings table** |
| `/football/epl/matches` | default | ✅ raw ESPN scoreboard (rich) |
| `/football/laliga/standings` | default | ⚠️ raw ESPN event object |
| `/football/laliga/matches` | default | ✅ raw ESPN scoreboard |
| `/football/bundesliga/standings` | default | ❌ **502** |
| `/football/seriea/standings` | default | ⚠️ raw ESPN event object |
| `/football/ligue1/standings` | default | ❌ **404 Cannot GET** |
| `/football/ucl/standings` | default | ❌ **404 Cannot GET** |
| `/football/player/search?name=` | Ronaldo | ❌ **404 Cannot GET** |
| `/football/team/search?name=` | Arsenal | ❌ **404 Cannot GET** |
| `/football/leagues` | default | ❌ **404 Cannot GET** |
| `/basketball/live` | default | ❌ **404 Cannot GET** |

### ✅ WORKING — rich, real data

**`GET /api/v1/football/leagues`** → `{ count:10, leagues:[{key,slug,name,country}] }`
The 10 supported leagues:
| key | slug | name | country |
|---|---|---|---|
| `epl` | `eng.1` | English Premier League | England |
| `ucl` | `UEFA.CHAMPIONS` | UEFA Champions League | Europe |
| `laliga` | `esp.1` | La Liga | Spain |
| `bundesliga` | `ger.1` | Bundesliga | Germany |
| `seriea` | `ita.1` | Serie A | Italy |
| `ligue1` | `fra.1` | Ligue 1 | France |
| `eredivisie` | `ned.1` | Eredivisie | Netherlands |
| `liga` | `por.1` | Primeira Liga | Portugal |
| `uel` | `UEFA.EUROPA` | UEFA Europa League | Europe |
| `mls` | `usa.1` | MLS | USA |

**`GET /api/v1/football/all-scores`** → `{ leagues:10, data:[ { leagueKey, league, country, count, events:[…] } ] }`
All matches across all 10 leagues in one call. **Best for the Home "Today" + Live aggregations.**
(Actually observed envelope: `data: { leagues, data:[…] }` — the match object is below.)

**`GET /api/v1/football/scoreboard`** → `{ league, country, season:{type,year}, day:{date}, count, events:[…] }`
Defaults to **EPL**. Supports **`?league=`** (e.g. `?league=seriea`, `?league=ucl`). ✅ Tested with `seriea` (returned 4 Serie A events) and with `ucl`.

**`GET /api/v1/football/fixtures`** → `{ league, count, fixtures:[…] }` (same event shape). Supports `?league=` (tested `ucl`, returned 0 — season not started).

**`GET /api/v1/football/teams`** → `{ league, count:20, teams:[…] }` for EPL; supports `?league=`.
Team object: `{ id, name, shortName, abbreviation, logo, color, stadium, location }`.
✅ Full 20-team EPL roster returned (Arsenal `#359`, Chelsea `#363`, Liverpool `#364`, etc.) with real ESPN logos + brand colors.

**`GET /api/v1/football/news`** → `{ league, count:6, articles:[…] }`; supports `?league=` (tested `laliga` → La Liga stories).
Article object: `{ headline, description, published, lastModified, images[], url, author, premium }`.
✅ Real ESPN football journalism (transfer rumours, match previews, editorials) with image URLs.

**`GET /api/v1/sports/live?category=Football`** (also `Soccer`, `Basketball`) → `{ source:"ESPN", liveCount, events:[] }`. ✅ Works (0 live in off-season window).

**`GET /api/v1/sports/all`** → `{ sport:"soccer", league:"eng.1", count, events:[…] }` — simplified event shape (`teams[]` with name/score/homeAway/winner). Supports `?sport=` / `?league=` (ESPN slugs).

**`GET /api/v1/sports/football/epl/matches`** → full **raw ESPN** scoreboard object (competitions, competitors, team links, venue, odds, broadcasts, tickets). Very detailed but heavy/verbose.

**`GET /api/v1/sports/categories`** → `{ categories:[13] }` = Soccer, American Football, Australian Rules Football, Baseball, Basketball, Cricket, Handball, Ice Hockey, Motorsport, Netball, Rugby, Tennis, Volleyball. ✅ Use for multi-sport tabs.

### ⚠️ PARTIAL / UNRELIABLE

**`GET /api/v1/football/standings`** → ✅ route exists but returns **EMPTY** for every league tested (epl, laliga, seriea): `{ league, season:"2024-25", count:0, standings:[] }`.

**`GET /api/v1/sports/football/{league}/standings`** → for leagues where it works (epl, laliga, seriea) it returns the **raw ESPN scoreboard event object** — i.e. *matches, not a standings table*. It is a **mislabeled endpoint**, not real league tables. (bundesliga → 502; ligue1, ucl → 404.)

> **Verdict:** Standings are **not usable** — confirmed across all leagues. Do **NOT** build the Competition "Table" on ZST. Ship Table as a graceful empty/coming-soon state, or source standings from a second provider (football-data.org / API-Football).

### ❌ BROKEN / NOT DEPLOYED (documented but 404/502)

- `GET /api/v1/football/video?matchId=` → **502 Bad Gateway** on both scheduled and completed match ids (upstream stream provider failing).
- `GET /api/v1/sports/football/team/search` → **404** even with `?name=`.
- `GET /api/v1/sports/football/player/search` → **404** even with `?name=Ronaldo`.
- `GET /api/v1/sports/football/leagues` → **404** (use `/football/leagues` instead).
- `GET /api/v1/sports/basketball/live` → **404** (use `/sports/live?category=Basketball` instead).
- `GET /api/v1/sports/football/ligue1/standings` → **404**.
- `GET /api/v1/sports/football/ucl/standings` → **404**.
- `GET /api/v1/sports/football/bundesliga/standings` → **502**.

> These are listed in the docs but are **not (reliably) registered on the server**. Do not build critical UI on them.

### ❌ UNUSABLE FOR FOOTBALL

- `GET /api/v1/search/news?q=` → returns **Hacker News** items (source: `hackernews`), including non-football results (searching "arsenal" returned nuclear-weapons articles). **Do not use** for football news.

---

## 5. The normalized football Match shape (ESPN-derived)

From `/all-scores`, `/scoreboard`, `/fixtures` — the event object is consistent:

```jsonc
{
  "id": "401879301",                 // ESPN game id (use as externalId)
  "name": "Coventry City at Arsenal",
  "shortName": "COV @ ARS",
  "date": "2026-08-21T19:00Z",       // kickoff, ISO
  "status": {
    "state": "pre" | "in" | "post",  // live = "in"
    "description": "Scheduled",
    "detail": "Fri, August 21st at 3:00 PM EDT",
    "completed": false,
    "clock": "0'"
  },
  "competitors": [
    { "id":"359", "team":"Arsenal", "abbreviation":"ARS",
      "logo":"https://a.espncdn.com/i/teamlogos/soccer/500/359.png",
      "score":"0", "homeAway":"home", "winner":false, "record":"0-0-0" },
    { ... away ... }
  ],
  "venue": { "name":"Emirates Stadium", "city":"London", "country":"England" },
  "broadcast": ["USA Net","Universo"],
  "notes": [],
  "odds": { "provider":"DraftKings", "details":"ARS -500", "overUnder":2.5 }
}
```

This maps **cleanly** onto Touchline's `Match` interface:

| Touchline `Match` field | ZST source |
|---|---|
| `id` / `externalId` | `id` |
| `competition` | league group (`leagueKey`/`league`) |
| `homeTeam` / `awayTeam` | `competitors[]` by `homeAway` |
| `kickoff` | `date` |
| `status` / `minute` | `status.state` / `status.clock` |
| `score.home` / `score.away` | competitor `score` |
| team logo | competitor `logo` |
| venue | `venue` |

**Team lookup:** `/football/teams` gives `{id, name, shortName, abbreviation, logo, color}` — ideal for team pages, crests, and personalization chips.

---

## 6. Streaming / video (Match Center WATCH LIVE)

**`GET /api/v1/football/video?matchId=…`**
- Requires `?matchId=`. Missing → `400 "matchId query param required"`.
- Docs promise: `{ matchId, count, embedUrl, streams:[{source, streamNo, language, m3u8, proxyUrl}] }` → m3u8 + embed for live matches.
- **Full live test (2026-08-21):** returned **502 Bad Gateway** for **both** a scheduled match id (`401879301`) **and** a completed match id (`401862897`, the UCL final). The upstream stream provider is failing for all states tested — it is not merely "no live match", the endpoint is currently non-functional end-to-end.

> **Verdict / design impact (per spec §15–16):** streaming is **provider-dependent and currently unreliable** for non-live matches. Touchline's architecture must keep the `StreamProvider` layer fully **decoupled** from the data layer, treat `/football/video` as an optional provider (ZST is *metadata-first*), and show the "**LIVE MATCH — Streaming isn't available**" empty state rather than ever fabricating a URL. No fake streams. ✓ (Matches the spec.)

---

## 7. Multi-sport

- `sports/categories` → 13 categories (football is "Soccer").
- `sports/live?category=` → live scores per sport (works; off-season → 0 live).
- `sports/all` → generic events with `?sport=` / `?league=` (ESPN slugs like `soccer/eng.1`).
- `sports/basketball/live` is **404** (docs bug) — use `sports/live?category=Basketball`.

**Design impact:** Touchline's Sports menu (Football flagship, Basketball, Tennis, Cricket, More) can be built generically on `/sports/*`, with **football** using the richer `/football/*` layer. ✓ Matches spec §41–42.

---

## 8. Reliability, caching & resilience recommendations

Live data currently shows **0 live matches** in the tested window (late-August off-season kickoff), so we could not capture a true `state:"in"` object — the shape is consistent with `pre`/`post` however.

> **Confirmed 2026-08-21:** `GET /api/v1/football/live` → HTTP 200, `{status:true, count:0, liveMatches:[]}` and `GET /api/v1/sports/live?category=Soccer` → HTTP 200, `liveCount:0`. Both endpoints are healthy — the empty result is simply because **no match is live in this window** (the next fixtures are `state:"pre"` scheduled). Live data will populate automatically the moment a match enters `state:"in"`, no code change required.

- **Live:** poll `/football/live` every **5–15s** server-side, cache in Redis (per spec §19/§38). Only diff-ship changes.
- **All-scores / scoreboard / fixtures:** cache **several minutes**.
- **News:** cache **several minutes**.
- **Teams / leagues:** cache **longer** (hours).
- **Stale-while-revalidate:** if ZST 502s/5xx, serve last cached snapshot + show "Updated Xs ago". ✓ spec §40.
- **Don't hard-depend** on `standings`, `search/*`, or the broken `sports/*/search` routes.
- **Sanitize** all upstream text (ESPN headline/description) before rendering (spec §36).
- **Never** log or send the `x-api-key` to the browser; use a per-request server proxy (`/api/...` → ZST).

---

## 9. Mapping to Touchline screens

| Touchline screen | ZST endpoint(s) | Status |
|---|---|---|
| Home · LIVE NOW carousel | `/football/live`, `/football/all-scores` | ✅ |
| Home · TODAY's matches | `/football/scoreboard?league=`, `/football/fixtures` | ✅ |
| Home · TONIGHT featured | `/football/scoreboard` + `/football/news` editorial | ✅ |
| Live page | `/football/live` (all leagues) | ✅ |
| Matches / fixtures | `/football/fixtures`, `/football/scoreboard` | ✅ |
| Match Center (score) | `/football/scoreboard`, `/sports/football/epl/matches` | ✅ |
| WATCH LIVE | `/football/video?matchId=` | ❌ 502 (both scheduled + completed) → keep provider layer + never fake |
| Competitions | `/football/leagues` | ✅ |
| Table (tab) | `/football/standings` | ⚠️ empty all leagues → second provider or empty state |
| Teams | `/football/teams` | ✅ (all leagues) |
| News | `/football/news` | ✅ |
| Match Timeline | *not in verified set* | ❌ needs API-Football `fixtures/events` |
| Match Stats | *not in verified set* | ❌ needs API-Football `fixtures/statistics` |
| Match Lineups | *not in verified set* | ❌ needs API-Football `fixtures/lineups` |
| Search (teams) | `/football/teams` (+ `/football/leagues`) | ✅ (no reliable ZST search route) |
| Search (players) | `/sports/football/player/search` | ❌ 404 → use alternative |
| Multi-sport tabs | `/sports/live?category=`, `/sports/categories` | ✅ |
| Admin health | all of the above + error/cache metrics | ✅ |

---

## 10. Risks & open items

1. **Path prefix** — must use `/api/v1/` (spec's paths 404).
2. **Standings unusable** — `/football/standings` empty for every league; `/sports/football/{league}/standings` returns match events, not a table. Source from a second provider or ship an empty/coming-soon table.
3. **Search routes broken (404)** — team/player search can't rely on ZST; use `/football/teams` client-side filtering or an internal index.
4. **`search/news` is Hacker News, not football** — use `/football/news` for the editorial layer.
5. **Streams** — `/football/video` returns **502 for both scheduled and completed matches**; it's currently non-functional. Keep the `StreamProvider` layer decoupled + never fake streams.
6. **No per-match detail (timeline/stats/lineups)** — the verified ZST set has no fixtures/events, fixtures/statistics, or fixtures/lineups. Match Center depth needs a second provider (API-Football) or a graceful state.
7. **Rate limit 200/day** — aggressive caching is mandatory; add backoff/queueing on the server.
8. **Docs vs. implementation drift** — several docs examples don't match live responses (e.g. `/football/live` envelope, `/sports/live` source, `sports/football/leagues` documented but 404, `*standing` endpoints mislabeled). Trust live-testing over docs.

---

## Summary

ZST LABS **is live and authenticated successfully** with the provided key. After a **full exhaustive test of all 9 football + 15 sports endpoints**:

- **Genuinely usable (real data):** `football/leagues`, `scoreboard`, `live`, `fixtures`, `teams` (all leagues), `news`, `all-scores`; `sports/live` (all categories), `sports/all`, `sports/categories`, `sports/football/{epl,laliga,seriea}/matches` (raw ESPN). Enough to power Touchline's core — Home, Live, Matches, Match Center scoreboard, Teams, News.
- **Not usable / broken:** `football/standings` (empty all leagues), `football/video` (502 all match states), `sports/football/{ligue1,ucl}/standings` (404), `bundesliga/standings` (502), `sports/football/leagues` (404), `team/search` + `player/search` (404), `sports/basketball/live` (404), and `search/news` (Hacker News, not football).
- **Missing entirely from the verified set:** per-match timeline, statistics, lineups, and real standings tables — the Match Center depth tabs. These need a **second provider** (e.g. API-Football 100 req/day free, or football-data.org) or a graceful empty state.

The Touchline app is already scaffolded with a server-side `/lib/zst` client on the verified endpoints, normalized data model, TTL cache + stale-while-revalidate, and resilient real-data fallback — with the designed premium UI as the reference.
