import { NextRequest, NextResponse } from "next/server";
import { getMatchById, getMatchDetail } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, stale, cachedAt } = await getMatchById(params.id);
    if (!data) {
      return NextResponse.json({ status: false, error: "Match not found" }, { status: 404 });
    }
    // Enrich with the richer raw ESPN object (form, records, colors) when available.
    const detail = await getMatchDetail(params.id, data.competition.key);
    const enriched = detail.data ?? data;
    return NextResponse.json({
      status: true,
      data: enriched,
      stale: stale || detail.stale,
      cachedAt: cachedAt ?? detail.cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
