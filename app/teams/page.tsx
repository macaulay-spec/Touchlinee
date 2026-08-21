"use client";
import Link from "next/link";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Team } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";
import { MatchListSkeleton, EmptyState } from "@/components/states";
import { Shield } from "lucide-react";

interface TeamsData {
  league: string;
  teams: Team[];
}

export default function TeamsPage() {
  const teams = usePoll<TeamsData>("/api/teams?league=epl", 60000);
  const list = teams.data?.teams ?? [];

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">Teams</h1>
        <p className="mt-1 text-soft">{teams.data?.league ?? "English Premier League"}</p>
      </header>
      {teams.loading && !teams.data ? (
        <MatchListSkeleton rows={8} />
      ) : list.length === 0 ? (
        <EmptyState icon={<Shield className="h-6 w-6" strokeWidth={1.5} />} title="No teams" subtitle="Team data isn't available right now." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {list.map((t) => (
            <Link key={t.id} href={`/teams/${t.id}`} className="group flex flex-col items-center gap-3 rounded-2xl bg-ink-2 hairline p-5 hover:bg-ink-3 transition-colors">
              <TeamLogo src={t.logo} name={t.name} size={48} />
              <p className="text-sm font-medium text-cream text-center leading-tight">{t.name}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
