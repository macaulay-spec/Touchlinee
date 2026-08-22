"use client";
import Link from "next/link";
import type { Match } from "@/lib/types";
import TeamLogo from "./TeamLogo";
import AnimatedScore from "./AnimatedScore";
import { formatClock, formatKickoffTime } from "@/lib/format";
import LiveDot from "./LiveDot";

export default function MatchRow({ match }: { match: Match }) {
  const isLive = match.status.state === "in";
  const showScores = isLive || match.status.state === "post";
  return (
    <Link
      href={`/matches/${match.id}`}
      className="group flex items-center gap-3 px-5 py-4 -mx-3 hover:bg-ink-3/50 rounded-2xl transition-colors"
    >
      {/* time or clock */}
      <div className="w-14 shrink-0">
        {isLive ? (
          <span className="tabular text-sm font-semibold text-live">{match.status.clock || "Live"}</span>
        ) : (
          <span className="tabular text-sm text-soft">{formatKickoffTime(match.kickoff)}</span>
        )}
      </div>

      <div className="flex-1 flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <TeamLogo src={match.homeTeam.logo} name={match.homeTeam.name} color={match.homeTeam.color} size={26} />
          <span className={`truncate text-sm ${isLive ? "font-medium text-cream" : "text-soft-2"}`}>{match.homeTeam.name}</span>
          {showScores && <AnimatedScore value={match.score.home} className="text-sm font-semibold text-cream tabular" />}
        </div>
        <div className="flex items-center gap-3 min-w-0">
          {showScores && <AnimatedScore value={match.score.away} className="text-sm font-semibold text-cream tabular" />}
          <span className={`truncate text-sm ${isLive ? "font-medium text-cream" : "text-soft-2"}`}>{match.awayTeam.name}</span>
          <TeamLogo src={match.awayTeam.logo} name={match.awayTeam.name} color={match.awayTeam.color} size={26} />
        </div>
      </div>

      <span className="shrink-0 text-soft opacity-0 group-hover:opacity-100 transition-opacity">›</span>
    </Link>
  );
}
