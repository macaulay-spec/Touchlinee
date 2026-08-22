import { NextResponse } from "next/server";
import { cacheStats } from "@/lib/cache";
import { BASE as GOAL_BASE } from "@/lib/goal/client";
import { getFixtures, getLeagues, getLiveMatches, getNews, getStandings, getTeams } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET() {
  const t0 = Date.now();
  const [live, fixtures, teams, news, leagues, standings] = await Promise.allSettled([
    getLiveMatches(),
    getFixtures("epl"),
    getTeams("epl"),
    getNews("epl"),
    getLeagues(),
    getStandings("epl"),
  ]);

  const status = (r: PromiseSettledResult<{ stale: boolean }>) =>
    r.status === "fulfilled" ? (r.value.stale ? "STALE" : "HEALTHY") : "ERROR";

  return NextResponse.json({
    status: true,
    source: "GOAL",
    base: GOAL_BASE,
    checkedAt: Date.now(),
    latencyMs: Date.now() - t0,
    cache: cacheStats(),
    services: {
      live: { status: status(live) },
      fixtures: { status: status(fixtures) },
      teams: { status: status(teams) },
      news: { status: status(news) },
      leagues: { status: status(leagues) },
      standings: { status: status(standings) },
      streaming: { status: "PROVIDER_DEPENDENT" },
    },
  });
}
