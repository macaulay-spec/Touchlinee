import Link from "next/link";
import { getLeagues } from "@/lib/zst/football";
import { CompetitionGlyph } from "@/components/CompetitionGlyph";
import { ErrorState } from "@/components/states";

export const dynamic = "force-dynamic";

export default async function CompetitionsPage() {
  const { data } = await getLeagues();
  if (!data.length) return <div className="pt-16"><ErrorState /></div>;
  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">Competitions</h1>
        <p className="mt-1 text-soft">Follow the world's biggest football leagues.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.map((c, i) => (
          <Link
            key={c.key}
            href={`/competitions/${c.key}`}
            className="group flex items-center gap-4 rounded-2xl bg-ink-2 hairline p-5 hover:bg-ink-3 transition-colors"
            style={{ animationDelay: `${i * 30}ms` }}
          >
            <CompetitionGlyph name={c.name} />
            <div className="min-w-0">
              <p className="font-semibold text-cream truncate">{c.name}</p>
              <p className="text-xs text-soft">{c.country}</p>
            </div>
            <span className="ml-auto text-soft opacity-0 group-hover:opacity-100 transition-opacity">›</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
