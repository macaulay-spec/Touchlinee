"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { usePoll } from "@/lib/hooks/usePoll";
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";
import type { Team } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";
import { MatchListSkeleton, EmptyState } from "@/components/states";

interface TeamsData {
  teams: Team[];
}

const DEFAULTS = ["359", "364", "382", "363"]; // Arsenal, Liverpool, Man City, Chelsea

export default function FavoritesPage() {
  const teams = usePoll<TeamsData>("/api/teams?league=epl", 60000);
  const [favorites, setFavorites] = useLocalStorage<string[]>("tl:favorites", DEFAULTS);

  const followed = (teams.data?.teams ?? []).filter((t) => favorites.includes(t.id));

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-6 flex items-center gap-3">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">My Teams</h1>
        <Heart className="h-6 w-6 text-live" fill="currentColor" strokeWidth={1.5} />
      </header>

      {teams.loading && !teams.data ? (
        <MatchListSkeleton rows={4} />
      ) : followed.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" strokeWidth={1.5} />}
          title="No followed teams"
          subtitle="Tap the heart on a team to follow it and personalize your feed."
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {followed.map((t) => (
            <div key={t.id} className="group relative flex flex-col items-center gap-3 rounded-2xl bg-ink-2 hairline p-5">
              <button
                onClick={() => setFavorites(favorites.filter((id) => id !== t.id))}
                className="absolute top-3 right-3 text-live hover:scale-110 transition-transform"
                aria-label={`Unfollow ${t.name}`}
              >
                <Heart className="h-4 w-4" fill="currentColor" strokeWidth={1.5} />
              </button>
              <Link href={`/teams/${t.id}`}>
                <TeamLogo src={t.logo} name={t.name} size={48} />
              </Link>
              <p className="text-sm font-medium text-cream text-center">{t.name}</p>
            </div>
          ))}
        </div>
      )}

      {/* All teams to add */}
      <section className="mt-10">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft mb-4">Follow more teams</h2>
        <div className="flex flex-wrap gap-2">
          {(teams.data?.teams ?? [])
            .filter((t) => !favorites.includes(t.id))
            .map((t) => (
              <button
                key={t.id}
                onClick={() => setFavorites([...favorites, t.id])}
                className="flex items-center gap-2 rounded-full bg-ink-3 hairline px-3 py-2 text-sm text-soft-2 hover:text-cream hover:bg-graphite transition-colors"
              >
                <TeamLogo src={t.logo} name={t.name} size={18} />
                {t.name}
              </button>
            ))}
        </div>
      </section>
    </div>
  );
}
