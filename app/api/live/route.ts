import { NextRequest, NextResponse } from "next/server";
import { getLiveMatches } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { data, stale, cachedAt } = await getLiveMatches();
    return NextResponse.json({
      status: true,
      data: { count: data.length, liveMatches: data },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
