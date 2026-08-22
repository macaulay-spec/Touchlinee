import { NextRequest, NextResponse } from "next/server";
import { resolveMatchStream } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { matchId: string } }) {
  const source = req.nextUrl.searchParams.get("source");
  const sid = req.nextUrl.searchParams.get("sid");
  try {
    const { data, stale, cachedAt } = await resolveMatchStream(params.matchId, source, sid);
    if (!data) {
      // No authorized stream — never fabricate one (spec §15).
      return NextResponse.json({ status: true, available: false, data: null, stale, cachedAt });
    }
    return NextResponse.json({ status: true, available: true, data, stale, cachedAt });
  } catch (e) {
    return NextResponse.json({ status: false, available: false, error: String(e) }, { status: 500 });
  }
}
