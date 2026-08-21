import { NextRequest, NextResponse } from "next/server";
import { getTeams } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, stale, cachedAt } = await getTeams("epl");
    const team = data.find((t) => t.id === params.id || t.externalId === params.id);
    if (!team) {
      return NextResponse.json({ status: false, error: "Team not found" }, { status: 404 });
    }
    return NextResponse.json({
      status: true,
      data: team,
      stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
