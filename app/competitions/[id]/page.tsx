import Link from "next/link";
import { notFound } from "next/navigation";
import { getLeagues, getScoreboard, getTeams } from "@/lib/zst/football";
import { CompetitionGlyph } from "@/components/CompetitionGlyph";
import TeamLogo from "@/components/TeamLogo";
import MatchRow from "@/components/MatchRow";
import { EmptyState, ErrorState } from "@/components/states";

export const dynamic = "force-dynamic";

export default async function CompetitionPage({ params }: { params: { id: string } }) {
  const leagues = await getLeagues();
  const comp = leagues.data.find((c) => c.key === params.id);
  if (!comp) notFound();

  const [score, teams] = await Promise.all([getScoreboard(comp.key), getTeams(comp.key)]);

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-8">
        <div className="flex items-center gap-4">
          <CompetitionGlyph name={comp.name} size={56} />
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">{comp.name}</h1>
            <p className="text-sm text-soft mt-1">{comp.country}</p>
          </div>
        </div>
      </header>

      <section className="mb-8">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft mb-4">Matches</h2>
        {score.data.length === 0 ? (
          <EmptyState title="No matches yet" subtitle={`No current fixtures for ${comp.name}.`} />
        ) : (
          <div className="bg-ink-2 hairline rounded-3xl overflow-hidden">
            {score.data.map((m) => (
              <MatchRow key={m.id} match={m} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft mb-4">Teams</h2>
        {teams.data.length === 0 ? (
          <EmptyState title="No teams listed" subtitle="Team data isn't available for this competition yet." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams.data.map((t) => (
              <Link key={t.id} href={`/teams/${t.id}`} className="flex items-center gap-3 rounded-2xl bg-ink-2 hairline p-4 hover:bg-ink-3 transition-colors">
                <TeamLogo src={t.logo} name={t.name} size={36} />
                <div className="min-w-0">
                  <p className="font-medium text-cream truncate">{t.name}</p>
                  <p className="text-xs text-soft">{t.abbreviation}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
