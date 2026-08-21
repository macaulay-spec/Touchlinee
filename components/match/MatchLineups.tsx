"use client";
import type { Match } from "@/lib/types";
import { EmptyState } from "@/components/states";
import { Users } from "lucide-react";

export default function MatchLineups({ m }: { m: Match }) {
  // Formation/squad data is not part of the verified ZST set.
  // The pitch-formation visual is ready to render player data.
  return (
    <EmptyState
      icon={<Users className="h-6 w-6" strokeWidth={1.5} />}
      title="Lineups available at kickoff"
      subtitle={`Starting XIs for ${m.homeTeam.name} and ${m.awayTeam.name} will appear here before the match begins.`}
    />
  );
}
