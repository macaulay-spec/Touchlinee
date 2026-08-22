import { NextRequest, NextResponse } from "next/server";
import { getSportsAll } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

// Multi-sport live feed. GOAL is football-only, so non-football categories
// return empty gracefully; football delegates to the live provider.
export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") || "Football";
  try {
    const { data, stale, cachedAt } = await getSportsAll(category);
    return NextResponse.json({
      status: true,
      data: { category, liveCount: data.length, events: data },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
