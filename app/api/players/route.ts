import { NextRequest, NextResponse } from "next/server";
import { searchPlayers } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json({ status: true, data: { count: 0, players: [] } });
  try {
    const { data, stale, cachedAt } = await searchPlayers(q);
    return NextResponse.json({
      status: true,
      data: { query: q, count: data.length, players: data },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
