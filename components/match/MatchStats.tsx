"use client";
import type { Match } from "@/lib/types";
import { EmptyState } from "@/components/states";
import { BarChart3 } from "lucide-react";

export default function MatchStats({ m }: { m: Match }) {
  // ZST does not expose per-match statistics in the verified set.
  // We show a graceful state; the comparison-bar visual language
  // is ready to render the moment stat data is available.
  return (
    <EmptyState
      icon={<BarChart3 className="h-6 w-6" strokeWidth={1.5} />}
      title="Stats not available yet"
      subtitle="Possession, shots and more for this match will appear here once available."
    />
  );
}
