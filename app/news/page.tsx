import Link from "next/link";
import Image from "next/image";
import { getNews } from "@/lib/zst/football";
import { formatRelative } from "@/lib/format";
import { ErrorState } from "@/components/states";

export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const { data } = await getNews();
  if (!data.length) return <div className="pt-16"><ErrorState /></div>;
  const [hero, ...rest] = data;

  return (
    <div className="animate-fade-in pt-8">
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream">News</h1>
        <p className="mt-1 text-soft">Editorial intelligence from across the football world.</p>
      </header>

      {/* Hero */}
      {hero.images[0] && (
        <Link href={`/news/${encodeURIComponent(hero.id)}`} className="group relative block overflow-hidden rounded-3xl mb-8 grain">
          <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full">
            <Image src={hero.images[0]} alt={hero.headline} fill className="object-cover" unoptimized />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent mb-3">
              <span>Featured</span><span className="h-1 w-1 rounded-full bg-accent" />
              <span className="text-soft">{hero.author ?? "Touchline"}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tightest text-cream leading-tight max-w-3xl">{hero.headline}</h2>
          </div>
        </Link>
      )}

      {/* Stories */}
      <div className="space-y-3">
        {rest.map((a) => (
          <Link key={a.id} href={`/news/${encodeURIComponent(a.id)}`} className="group flex gap-4 rounded-2xl bg-ink-2 hairline p-4 hover:bg-ink-3 transition-colors">
            {a.images[0] ? (
              <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl">
                <Image src={a.images[0]} alt="" fill className="object-cover" unoptimized />
              </div>
            ) : (
              <div className="h-20 w-28 shrink-0 rounded-xl bg-ink-3" />
            )}
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-sm font-medium text-cream group-hover:text-accent transition-colors">{a.headline}</p>
              <p className="mt-1.5 line-clamp-2 text-xs text-soft">{a.description}</p>
              <div className="mt-2 flex items-center gap-2 text-[11px] text-soft/80">
                <span>{a.author ?? "Touchline"}</span>
                <span className="h-0.5 w-0.5 rounded-full bg-soft" />
                <span>{formatRelative(a.published)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
