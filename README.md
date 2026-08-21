# Touchline ⚽

**Premium Football Intelligence, Live Scores & Sports Experience.**

A football-first sports platform — cinematic, minimal, Apple-level polished.
Data is powered by the **ZST LABS** API (ESPN-sourced), fetched strictly **server-side**.

> Full research & endpoint testing report: [`ZST_LABS_API_RESEARCH_REPORT.md`](./ZST_LABS_API_RESEARCH_REPORT.md)
> UI/UX design reference: [`design/`](./design)

---

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** — restrained premium design system (near-black, graphite, one accent)
- **Framer Motion** — subtle spring/transition motion
- **Lucide** — thin, minimal icons
- **PWA** — installable manifest + icons

## Architecture (spec §17–19)

```
ZST LABS (api.zstlab.cyou, x-api-key header)
      ↓  (server only — key never sent to browser)
Touchline server  ── lib/zst/* (client + football + sports + normalize)
      ↓  in-memory TTL cache + stale-while-revalidate
Internal API  ──  /api/live, /api/matches, /api/matches/[id], ...
      ↓
Frontend (Next.js pages, polling for live)
```

- **`lib/zst/client.ts`** — server-side client; key from `process.env.ZST_API_KEY`.
- **`lib/zst/football.ts`** — normalized football service (leagues, live, scores, fixtures, teams, news, streams).
- **`lib/normalize.ts`** — maps raw ZST (ESPN) shapes → internal `Match`/`Team`/`News` model. Raw responses are never sent to the client.
- **`lib/data/seed.ts`** — real responses captured from the API, used only as a resilience fallback when ZST is unreachable (never fabricated live data).
- **`lib/cache.ts`** — in-memory TTL cache with SWR (Redis-swappable).

## Live updates

Live pages poll `/api/live` every **5–15s** (spec §38). The moment a match enters
`state: "in"`, it appears automatically — no code change needed. When no match is
live, the designed empty state is shown ("The pitch is quiet for now").

## Streaming (spec §15–16)

Streaming is a **provider-agnostic layer** (`StreamProvider`) and fully decoupled
from the data layer. The app **never fabricates stream URLs** — if `/football/video`
returns no authorized stream, the UI shows "Streaming isn't available" and directs
users to the live timeline.

## Setup

```bash
cp .env.example .env.local   # set ZST_API_KEY
npm install
npm run dev                  # http://localhost:3000
```

## Screens

`/` · `/live` · `/matches` · `/matches/[id]` · `/matches/[id]/watch` ·
`/competitions` · `/competitions/[id]` · `/teams` · `/teams/[id]` ·
`/news` · `/news/[id]` · `/search` (⌘K) · `/favorites` · `/notifications` ·
`/settings` · `/profile` · `/more` · `/admin` (API health)
