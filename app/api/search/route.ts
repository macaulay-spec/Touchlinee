import { NextRequest, NextResponse } from "next/server";
import { getAllScores, getLeagues, getNews, searchTeams, searchPlayers } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  if (!q) {
    return NextResponse.json({ status: true, data: { query: q, teams: [], matches: [], competitions: [], news: [] } });
  }
  try {
    const [leaguesR, allR, newsR] = await Promise.all([getLeagues(), getAllScores(), getNews()]);
    const teamsR = await searchTeams(q);
    const playersR = await searchPlayers(q);
    const teams = teamsR.data;
    const players = playersR.data;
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
      data: { query: q, teams, players, matches, competitions, news },
      stale: teamsR.stale || leaguesR.stale || allR.stale || newsR.stale || playersR.stale,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
