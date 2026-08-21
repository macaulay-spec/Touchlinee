import { NextRequest, NextResponse } from "next/server";
import { getAllScores } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const league = req.nextUrl.searchParams.get("league");
  try {
    const { data, stale, cachedAt } = await getAllScores();
    const matches = league ? data.matches.filter((m) => m.competition.key === league) : data.matches;
    return NextResponse.json({
      status: true,
      data: { leagues: data.leagues, count: matches.length, matches },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
