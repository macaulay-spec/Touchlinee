import { NextRequest, NextResponse } from "next/server";
import { getMatchStats } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, stale, cachedAt } = await getMatchStats(params.id);
    return NextResponse.json({
      status: true,
      data: { count: data.length, statistics: data },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
