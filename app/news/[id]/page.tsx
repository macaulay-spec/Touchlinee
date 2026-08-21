import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNews } from "@/lib/zst/football";
import { formatRelative } from "@/lib/format";
import { ChevronLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewsArticlePage({ params }: { params: { id: string } }) {
  const { data } = await getNews();
  const article = data.find((a) => a.id === decodeURIComponent(params.id));
  if (!article) notFound();

  return (
    <div className="animate-fade-in pt-6 max-w-3xl mx-auto">
      <Link href="/news" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors mb-6">
        <ChevronLeft className="h-4 w-4" /> News
      </Link>

      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent mb-3">
        <span>Football</span><span className="h-1 w-1 rounded-full bg-accent" />
        <span className="text-soft normal-case">{formatRelative(article.published)}</span>
      </div>

      <h1 className="text-3xl sm:text-4xl font-bold tracking-tightest text-cream leading-tight">{article.headline}</h1>

      {article.author && <p className="mt-3 text-sm text-soft">By {article.author}</p>}

      {article.images[0] && (
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl mt-6">
          <Image src={article.images[0]} alt={article.headline} fill className="object-cover" unoptimized />
        </div>
      )}

      <div className="mt-8 space-y-5 text-soft-2 leading-relaxed">
        <p>{article.description}</p>
        <p>
          This story is syndicated from the original source. Read the full article on the publisher's site.
        </p>
        {article.url && (
          <a
            href={article.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors"
          >
            Read original article
          </a>
        )}
      </div>
    </div>
  );
}
