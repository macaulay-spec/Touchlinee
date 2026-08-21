import { notFound } from "next/navigation";
import { getTeams, getAllScores } from "@/lib/zst/football";
import TeamLogo from "@/components/TeamLogo";
import MatchRow from "@/components/MatchRow";
import { EmptyState, ErrorState } from "@/components/states";

export const dynamic = "force-dynamic";

export default async function TeamPage({ params }: { params: { id: string } }) {
  const teams = await getTeams("epl");
  const team = teams.data.find((t) => t.id === params.id);
  if (!team) notFound();

  const all = await getAllScores();
  const fixtures = all.data.matches.filter(
    (m) => m.homeTeam.id === team.id || m.awayTeam.id === team.id,
  );

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-8 flex items-center gap-5">
        <div className="h-20 w-20 rounded-full bg-ink-2 hairline flex items-center justify-center">
          <TeamLogo src={team.logo} name={team.name} size={72} />
        </div>
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">{team.name}</h1>
          <p className="text-sm text-soft mt-1">{team.abbreviation} · {team.location ?? "England"}</p>
        </div>
      </header>

      <section>
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-soft mb-4">Fixtures</h2>
        {fixtures.length === 0 ? (
          <EmptyState title="No fixtures" subtitle={`No upcoming matches for ${team.name}.`} />
        ) : (
          <div className="bg-ink-2 hairline rounded-3xl overflow-hidden">
            {fixtures.map((m) => (
              <MatchRow key={m.id} match={m} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
