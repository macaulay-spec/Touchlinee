"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Radio, CalendarDays } from "lucide-react";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Match } from "@/lib/types";
import { ScoreboardCard } from "@/components/ScoreboardCard";
import MatchRow from "@/components/MatchRow";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import LiveDot from "@/components/LiveDot";
import { formatKickoffTime, formatDayHeader, isToday } from "@/lib/format";

interface LiveData {
  count: number;
  liveMatches: Match[];
}
interface MatchesData {
  leagues: string[];
  matches: Match[];
}

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomeClient() {
  const live = usePoll<LiveData>("/api/live", 10000);
  const all = usePoll<MatchesData>("/api/matches", 30000);

  const liveMatches = live.data?.liveMatches ?? [];
  // Today's matches = anything kicking off today (scheduled, live, or finished today).
  const today = (all.data?.matches ?? []).filter((m) => isToday(m.kickoff));
  // Featured = a live match if any, else the first upcoming today match.
  const featured =
    liveMatches[0] ??
    today.find((m) => m.status.state === "pre") ??
    today[0];

  const byLeague = new Map<string, Match[]>();
  for (const m of today) {
    const arr = byLeague.get(m.competition.name) ?? [];
    arr.push(m);
    byLeague.set(m.competition.name, arr);
  }

  return (
    <div className="animate-fade-in">
      {/* Greeting */}
      <section className="pt-8 pb-6">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream"
        >
          {greeting()}
        </motion.h1>
        <p className="mt-1 text-soft">Here's what's happening in football today.</p>
      </section>

      {/* LIVE NOW */}
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft inline-flex items-center gap-2">
            {liveMatches.length > 0 ? <LiveDot className="!text-live" /> : null}
            Live Now
          </h2>
        </div>

        {liveMatches.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto no-scrollbar -mx-4 px-4 pb-2 snap-x">
            {liveMatches.map((m, i) => (
              <div key={m.id} className="snap-start">
                <ScoreboardCard match={m} index={i} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Radio className="h-6 w-6" strokeWidth={1.5} />}
            title="No live matches"
            subtitle="The pitch is quiet for now. Check today's fixtures below."
          />
        )}
      </section>

      {/* Featured match */}
      {featured && (
        <section className="mb-12">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft mb-4">Tonight</h2>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href={`/matches/${featured.id}`}
              className="group relative block overflow-hidden rounded-3xl shadow-lift grain"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/60 to-ink" />
              <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/10 blur-[80px]" />
              <div className="relative px-6 sm:px-10 py-10 sm:py-14">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-soft">
                  <span>{featured.competition.name}</span>
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  <span className="tabular">{featured.kickoff ? formatKickoffTime(featured.kickoff) : ""}</span>
                </div>
                <h3 className="mt-4 text-4xl sm:text-6xl font-bold tracking-tightest text-cream leading-[0.95]">
                  {featured.homeTeam.name}
                  <span className="text-soft mx-3">vs</span>
                  {featured.awayTeam.name}
                </h3>
                <div className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-accent group-hover:gap-3 transition-all">
                  Match Center <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </div>
              </div>
            </Link>
          </motion.div>
        </section>
      )}

      {/* TODAY's matches */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft">Today</h2>
          <Link href="/matches" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors">
            All fixtures <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        {all.loading && !all.data ? (
          <MatchListSkeleton rows={4} />
        ) : today.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-6 w-6" strokeWidth={1.5} />}
            title="No fixtures today"
            subtitle="Check back soon for upcoming matches."
            action="Browse matches"
            onAction={() => (window.location.href = "/matches")}
          />
        ) : (
          <div className="space-y-6">
            {Array.from(byLeague.entries()).map(([league, matches]) => (
              <div key={league}>
                <div className="flex items-center gap-3 mb-2 px-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-soft">{league}</span>
                  <span className="h-px flex-1 bg-line" />
                </div>
                <div className="bg-ink-2 hairline rounded-3xl overflow-hidden">
                  {matches.map((m) => (
                    <MatchRow key={m.id} match={m} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
