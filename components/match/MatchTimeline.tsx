"use client";
import { motion } from "framer-motion";
import type { Match, MatchEvent } from "@/lib/types";
import { usePoll } from "@/lib/hooks/usePoll";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import { Clock3, Trophy } from "lucide-react";

export default function MatchTimeline({ m, id }: { m: Match; id: string }) {
  const events = usePoll<{ events: MatchEvent[] }>(`/api/matches/${id}/events`, 15000);
  const list = events.data?.events ?? [];

  if (events.loading && !events.data) return <MatchListSkeleton rows={4} />;

  if (list.length === 0) {
    return (
      <EmptyState
        icon={<Clock3 className="h-6 w-6" strokeWidth={1.5} />}
        title="Timeline coming soon"
        subtitle={`Match events for ${m.homeTeam.name} vs ${m.awayTeam.name} will appear here once available.`}
      />
    );
  }

  return (
    <div className="relative">
      <div className="absolute left-[15px] top-2 bottom-2 w-px bg-line" />
      <div className="space-y-5">
        {[...list].sort((a, b) => b.minute - a.minute).map((e) => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative flex items-start gap-4 pl-0"
          >
            <span className="relative z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink-3 hairline">
              <Trophy className="h-4 w-4 text-accent" strokeWidth={1.5} />
            </span>
            <div>
              <span className="tabular text-sm font-semibold text-cream">{e.minute}&prime;</span>
              <p className="mt-0.5 text-sm text-soft-2">
                {e.player ?? e.team} <span className="text-accent">⚽ Goal</span>
                {e.isPenalty && <span className="text-soft"> (pen)</span>}
              </p>
              {e.team && <p className="text-xs text-soft">{e.team}</p>}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
