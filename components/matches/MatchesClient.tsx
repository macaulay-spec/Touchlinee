"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Match } from "@/lib/types";
import MatchRow from "@/components/MatchRow";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import { CalendarDays } from "lucide-react";
import { isToday } from "@/lib/format";

interface MatchesData {
  leagues: string[];
  matches: Match[];
}

const days = ["Today", "Tomorrow"] as const;
type Day = (typeof days)[number];

function isOnDate(iso: string | null, target: Date): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
}

export default function MatchesClient() {
  const [day, setDay] = useState<Day>("Today");
  const all = usePoll<MatchesData>("/api/matches", 30000);

  const target = new Date();
  if (day === "Tomorrow") target.setDate(target.getDate() + 1);

  const matches = (all.data?.matches ?? []).filter((m) => isOnDate(m.kickoff, target));
  const byLeague = new Map<string, Match[]>();
  for (const m of matches) {
    const arr = byLeague.get(m.competition.name) ?? [];
    arr.push(m);
    byLeague.set(m.competition.name, arr);
  }

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">Matches</h1>
        <p className="mt-1 text-soft">Fixtures and scores across every competition.</p>
      </header>

      <div className="flex gap-2 mb-6">
        {days.map((d) => {
          const active = day === d;
          return (
            <button
              key={d}
              onClick={() => setDay(d)}
              className={`relative px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                active ? "text-ink" : "text-soft hover:text-cream"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="day-pill"
                  className="absolute inset-0 bg-accent rounded-full"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{d}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={day}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          {all.loading && !all.data ? (
            <MatchListSkeleton rows={6} />
          ) : matches.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-6 w-6" strokeWidth={1.5} />}
              title="No fixtures"
              subtitle="No matches scheduled for this day."
            />
          ) : (
            <div className="space-y-6">
              {Array.from(byLeague.entries()).map(([league, ms]) => (
                <div key={league}>
                  <div className="flex items-center gap-3 mb-2 px-3">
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
