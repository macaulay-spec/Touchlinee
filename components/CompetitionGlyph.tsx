"use client";
import { Trophy, Star, Shield, Flame, Globe, Crown, Medal } from "lucide-react";

const map: Record<string, any> = {
  "English Premier League": Trophy,
  "UEFA Champions League": Crown,
  "La Liga": Star,
  "Bundesliga": Shield,
  "Serie A": Flame,
  "Ligue 1": Globe,
  "Eredivisie": Globe,
  "Primeira Liga": Medal,
  "UEFA Europa League": Crown,
  "MLS": Star,
};

export function CompetitionGlyph({ name, size = 40 }: { name: string; size?: number }) {
  const Icon = map[name] ?? Trophy;
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full bg-ink-3 hairline text-soft"
      style={{ width: size, height: size }}
    >
      <Icon style={{ width: size * 0.42, height: size * 0.42 }} strokeWidth={1.5} />
    </div>
  );
}
