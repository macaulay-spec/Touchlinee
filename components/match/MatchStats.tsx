"use client";
import type { Match } from "@/lib/types";
import { usePoll } from "@/lib/hooks/usePoll";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import { BarChart3 } from "lucide-react";

interface StatsData {
  statistics: Array<Record<string, unknown>>;
}

/** Renders GOAL API match statistics as comparison bars when available. */
export default function MatchStats({ m, id }: { m: Match; id: string }) {
  const stats = usePoll<StatsData>(`/api/matches/${id}/stats`, 20000);
  const list = stats.data?.statistics ?? [];

  if (stats.loading && !stats.data) return <MatchListSkeleton rows={5} />;

  if (list.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-6 w-6" strokeWidth={1.5} />}
        title="Stats not available yet"
        subtitle="Possession, shots and more for this match will appear here once available."
      />
    );
  }

  return (
    <div className="space-y-4">
      {list.map((row, i) => {
        const label = String(row?.label ?? row?.name ?? row?.title ?? "Stat");
        const home = Number(row?.home ?? row?.homeValue ?? 0);
        const away = Number(row?.away ?? row?.awayValue ?? 0);
        const total = home + away || 1;
        const homePct = (home / total) * 100;
        return (
          <div key={i} className="bg-ink-2 hairline rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="tabular text-lg font-semibold text-cream">{home}</span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-soft">{label}</span>
              <span className="tabular text-lg font-semibold text-cream">{away}</span>
            </div>
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-ink-3">
              <div className="bg-accent" style={{ width: `${homePct}%` }} />
              <div className="flex-1 bg-graphite" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
