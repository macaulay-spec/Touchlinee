// ─────────────────────────────────────────────────────────────
// Normalize raw ZST (ESPN-derived) payloads into Touchline's
// internal model (spec §20). Never expose raw responses.
// ─────────────────────────────────────────────────────────────

import { Competition, Match, NewsArticle, Team } from "@/lib/types";
import { ZstArticle, ZstEvent, ZstLeague, ZstTeam } from "@/lib/zst/types";

export function normalizeCompetition(l: ZstLeague): Competition {
  return { key: l.key, slug: l.slug ?? null, name: l.name, country: l.country };
}

export function normalizeTeam(t: ZstTeam): Team {
  return {
    id: t.id,
    externalId: t.id,
    name: t.name,
    shortName: t.shortName ?? t.name,
    abbreviation: t.abbreviation ?? "",
    logo: t.logo ?? null,
    color: t.color ?? null,
    location: t.location ?? null,
    record: null,
    form: null,
  };
}

function teamFromCompetitor(c: NonNullable<ZstEvent["competitors"]>[number]): Team {
  return {
    id: c.id,
    externalId: c.id,
    name: c.team ?? "Unknown",
    shortName: c.team ?? "Unknown",
    abbreviation: c.abbreviation ?? "",
    logo: c.logo ?? null,
    color: null,
    location: c.team ?? null,
    record: c.record ?? null,
    form: null,
  };
}

export function normalizeMatch(e: ZstEvent, competition: Competition): Match {
  const comps = e.competitors ?? [];
  const home = comps.find((c) => c.homeAway === "home") ?? comps[0];
  const away = comps.find((c) => c.homeAway === "away") ?? comps[1];

  const minute = (() => {
    const raw = e.status?.clock;
    if (!raw) return null;
    const m = parseInt(raw.replace(/[^\d]/g, ""), 10);
    return Number.isFinite(m) ? m : null;
  })();

  return {
    id: e.id,
    externalId: e.id,
    name: e.name,
    shortName: e.shortName ?? e.name,
    kickoff: e.date ?? null,
    competition,
    status: {
      state: e.status?.state ?? "pre",
      description: e.status?.description ?? null,
      detail: e.status?.detail ?? null,
      completed: e.status?.completed ?? false,
      clock: e.status?.clock ?? null,
      minute,
    },
    homeTeam: home ? teamFromCompetitor(home) : blankTeam(),
    awayTeam: away ? teamFromCompetitor(away) : blankTeam(),
    score: {
      home: parseInt(home?.score ?? "0", 10) || 0,
      away: parseInt(away?.score ?? "0", 10) || 0,
    },
    venue: e.venue ? { name: e.venue.name ?? null, city: e.venue.city ?? null, country: e.venue.country ?? null } : null,
    broadcast: e.broadcast ?? [],
    notes: e.notes ?? [],
    odds: {
      provider: e.odds?.provider ?? null,
      details: e.odds?.details ?? null,
      overUnder: e.odds?.overUnder ?? null,
    },
    stream: null,
  };
}

function blankTeam(): Team {
  return {
    id: "",
    externalId: "",
    name: "TBD",
    shortName: "TBD",
    abbreviation: "",
    logo: null,
    color: null,
    location: null,
    record: null,
    form: null,
  };
}

export function normalizeArticle(a: ZstArticle, idFallback: string): NewsArticle {
  return {
    id: a.url || idFallback,
    headline: a.headline,
    description: a.description ?? "",
    published: a.published ?? "",
    url: a.url ?? "",
    author: a.author ?? null,
    images: a.images ?? [],
    premium: a.premium ?? false,
  };
}
