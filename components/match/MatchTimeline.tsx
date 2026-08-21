"use client";
import type { Match } from "@/lib/types";
import { EmptyState } from "@/components/states";
import { Clock3 } from "lucide-react";

export default function MatchTimeline({ m }: { m: Match }) {
  // ZST does not currently expose per-match timeline events, so we
  // show a graceful state. When event data becomes available this
  // renders the chronological feed (goal/substitution/card).
  return (
    <EmptyState
      icon={<Clock3 className="h-6 w-6" strokeWidth={1.5} />}
      title="Timeline coming soon"
      subtitle={`Match events for ${m.homeTeam.name} vs ${m.awayTeam.name} will appear here once the action gets going.`}
    />
  );
}
