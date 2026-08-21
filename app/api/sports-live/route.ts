import { NextRequest, NextResponse } from "next/server";
import { zstGet } from "@/lib/zst/client";
import { ZstEvent } from "@/lib/zst/types";

export const dynamic = "force-dynamic";

// Forward to ZST sports/live server-side (multi-sport tabs).
export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") || "Football";
  try {
    const r = await zstGet<{ source?: string; liveCount?: number; events?: ZstEvent[] }>("/api/v1/sports/live", {
      params: { category },
      ttl: 10000,
    });
    const events = r.data?.events ?? [];
    return NextResponse.json({
      status: true,
      data: { category, liveCount: r.data?.liveCount ?? events.length, events },
      stale: r.stale,
      cachedAt: r.cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
