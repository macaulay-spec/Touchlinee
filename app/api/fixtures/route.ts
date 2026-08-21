import { NextRequest, NextResponse } from "next/server";
import { getFixtures } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const league = req.nextUrl.searchParams.get("league") || "epl";
  try {
    const { data, stale, cachedAt } = await getFixtures(league);
    return NextResponse.json({
      status: true,
      data: { league, count: data.length, fixtures: data },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
