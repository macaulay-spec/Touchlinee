import { NextRequest, NextResponse } from "next/server";
import { getAllScores, getLeagues, getNews, getTeams } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  if (!q) {
    return NextResponse.json({ status: true, data: { query: q, teams: [], matches: [], competitions: [], news: [] } });
  }
  try {
    const [teamsR, leaguesR, allR, newsR] = await Promise.all([getTeams("epl"), getLeagues(), getAllScores(), getNews()]);
    const teams = teamsR.data.filter(
      (t) => t.name.toLowerCase().includes(q) || t.abbreviation.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q),
    );
    const competitions = leaguesR.data.filter(
      (c) => c.name.toLowerCase().includes(q) || c.key.includes(q),
    );
    const matches = allR.data.matches.filter(
      (m) =>
        m.homeTeam.name.toLowerCase().includes(q) ||
        m.awayTeam.name.toLowerCase().includes(q) ||
        m.competition.name.toLowerCase().includes(q),
    );
    const news = newsR.data.filter(
      (n) => n.headline.toLowerCase().includes(q) || n.description.toLowerCase().includes(q),
    );
    return NextResponse.json({
      status: true,
      data: { query: q, teams, matches, competitions, news },
      stale: teamsR.stale || leaguesR.stale || allR.stale || newsR.stale,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
