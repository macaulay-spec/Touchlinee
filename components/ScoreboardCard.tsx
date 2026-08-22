"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import type { Match } from "@/lib/types";
import TeamLogo from "./TeamLogo";
import AnimatedScore from "./AnimatedScore";
import { formatClock } from "@/lib/format";
import LiveDot from "./LiveDot";

export function ScoreboardCard({ match, index = 0 }: { match: Match; index?: number }) {
  const isLive = match.status.state === "in";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
    >
      <Link
        href={`/matches/${match.id}`}
        className="group relative block overflow-hidden rounded-3xl bg-ink-2 hairline shadow-soft p-5 min-w-[280px] sm:min-w-[320px]"
      >
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-soft">
            {match.competition.name}
          </span>
          {isLive ? <LiveDot /> : <span className="text-[11px] text-soft tabular">{formatClock(match.status.clock, match.status.state)}</span>}
        </div>

        <div className="flex items-center gap-3">
          <TeamLogo src={match.homeTeam.logo} name={match.homeTeam.name} color={match.homeTeam.color} size={40} />
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-cream">{match.homeTeam.name}</p>
          </div>
          <AnimatedScore value={match.score.home} className="text-2xl font-bold text-cream" />
        </div>

        <div className="my-2.5 h-px bg-line" />

        <div className="flex items-center gap-3">
          <TeamLogo src={match.awayTeam.logo} name={match.awayTeam.name} color={match.awayTeam.color} size={40} />
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-cream">{match.awayTeam.name}</p>
          </div>
          <AnimatedScore value={match.score.away} className="text-2xl font-bold text-cream" />
        </div>

        {isLive && match.status.clock && (
          <div className="mt-4 flex items-center justify-center">
            <span className="tabular text-lg font-semibold text-soft-2">{match.status.clock}</span>
          </div>
        )}
      </Link>
    </motion.div>
  );
}
