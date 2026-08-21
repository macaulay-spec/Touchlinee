"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Match } from "@/lib/types";
import MatchRow from "@/components/MatchRow";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import { Radio } from "lucide-react";

const filters = ["All", "Football", "Basketball", "Tennis", "Cricket"] as const;
type Filter = (typeof filters)[number];

interface LiveData {
  count: number;
  liveMatches: Match[];
}

export default function LiveClient() {
  const [filter, setFilter] = useState<Filter>("Football");
  const live = usePoll<LiveData>("/api/live", 10000);
  // Multi-sport live feed per category (football default; others on demand)
  const otherSport = filter === "Football" || filter === "All" ? null : filter;
  const sportLive = usePoll<{ liveCount: number; events: Match[] }>(
    otherSport ? `/api/sports-live?category=${encodeURIComponent(otherSport)}` : "/api/sports-live?category=Football",
    15000,
  );

  const matches = filter === "Football" || filter === "All" ? live.data?.liveMatches ?? [] : sportLive.data?.events ?? [];

  const byLeague = new Map<string, Match[]>();
  for (const m of matches) {
    const arr = byLeague.get(m.competition.name) ?? [];
    arr.push(m);
    byLeague.set(m.competition.name, arr);
  }

  const filteredMatches = matches;

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">Live</h1>
          {matches.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-live/10">
              <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse-dot" />
              <span className="text-xs font-semibold text-live tabular">{matches.length} matches</span>
            </span>
          )}
        </div>
        <p className="mt-1 text-soft">
          {matches.length > 0 ? `${matches.length} matches happening now` : "Live football across every league"}
        </p>
      </header>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar -mx-4 px-4">
        {filters.map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`relative shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                active ? "text-ink" : "text-soft hover:text-cream"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="live-filter"
                  className="absolute inset-0 bg-accent rounded-full"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{f}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={filter}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {live.loading && !live.data ? (
            <MatchListSkeleton rows={5} />
          ) : filteredMatches.length === 0 ? (
            <EmptyState
              icon={<Radio className="h-6 w-6" strokeWidth={1.5} />}
              title="No live matches"
              subtitle={
                filter === "Football" || filter === "All"
                  ? "The pitch is quiet for now. Check today's fixtures."
                  : `${filter} isn't live right now.`
              }
              action="View fixtures"
              onAction={() => (window.location.href = "/matches")}
            />
          ) : (
            <div className="space-y-6">
              {Array.from(byLeague.entries()).map(([league, ms]) => (
                <div key={league}>
                  <div className="flex items-center gap-3 mb-2 px-3">
                    <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse-dot" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-soft">{league}</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                  <div className="bg-ink-2 hairline rounded-3xl overflow-hidden">
                    {ms.map((m) => (
                      <MatchRow key={m.id} match={m} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
