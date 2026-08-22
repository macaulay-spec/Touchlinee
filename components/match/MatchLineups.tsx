"use client";
import type { Match } from "@/lib/types";
import { usePoll } from "@/lib/hooks/usePoll";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import { Users } from "lucide-react";

interface LineupsData {
  data: unknown;
}

/** Renders GOAL API lineups/formations when available. */
export default function MatchLineups({ m, id }: { m: Match; id: string }) {
  const lineups = usePoll<LineupsData>(`/api/matches/${id}/lineups`, 20000);
  const data = lineups.data?.data;

  if (lineups.loading && !lineups.data) return <MatchListSkeleton rows={4} />;

  if (!data) {
    return (
      <EmptyState
        icon={<Users className="h-6 w-6" strokeWidth={1.5} />}
        title="Lineups available at kickoff"
        subtitle={`Starting XIs for ${m.homeTeam.name} and ${m.awayTeam.name} will appear here before the match begins.`}
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {[
        { key: "home", label: m.homeTeam.name, teams: (data as any)?.home },
        { key: "away", label: m.awayTeam.name, teams: (data as any)?.away },
      ].map((side) => (
        <div key={side.key} className="bg-ink-2 hairline rounded-2xl p-5">
          <p className="mb-3 text-sm font-semibold text-cream">{side.label}</p>
          {Array.isArray(side.teams) && side.teams.length ? (
            <ul className="space-y-1.5">
              {side.teams.map((p: any, i: number) => (
                <li key={i} className="flex items-center gap-2 text-sm text-soft-2">
                  {p?.number && <span className="tabular w-5 text-soft">{p.number}</span>}
                  <span>{p?.name ?? p?.player ?? `Player ${i + 1}`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-soft">Lineup data isn't available yet.</p>
          )}
        </div>
      ))}
    </div>
  );
}
