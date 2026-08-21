import { NextResponse } from "next/server";
import { getLeagues } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, stale, cachedAt } = await getLeagues();
    return NextResponse.json({
      status: true,
      data: { count: data.length, competitions: data },
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
