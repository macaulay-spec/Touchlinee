import { NextRequest, NextResponse } from "next/server";
import { getMatchById } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, stale, cachedAt } = await getMatchById(params.id);
    if (!data) {
      return NextResponse.json({ status: false, error: "Match not found" }, { status: 404 });
    }
    return NextResponse.json({
      status: true,
      data,
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
