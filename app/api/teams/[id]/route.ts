import { NextRequest, NextResponse } from "next/server";
import { getTeam, getTeamSquad, getTeamStats } from "@/lib/zst/football";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, stale, cachedAt } = await getTeam(params.id);
    if (!data) return NextResponse.json({ status: false, error: "Team not found" }, { status: 404 });

    const [squad, stats] = await Promise.all([
      getTeamSquad(params.id).catch(() => ({ data: [] as never[], stale: false })),
      getTeamStats(params.id).catch(() => ({ data: null, stale: false })),
    ]);

    return NextResponse.json({
      status: true,
      data: { ...data, squad: squad.data ?? [], stats: stats.data ?? null },
      stale: stale || squad.stale || stats.stale,
      cachedAt: cachedAt ?? null,
      updatedAt: Date.now(),
    });
  } catch (e) {
    return NextResponse.json({ status: false, error: String(e) }, { status: 500 });
  }
}
