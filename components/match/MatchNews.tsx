"use client";
import Link from "next/link";
import Image from "next/image";
import { usePoll } from "@/lib/hooks/usePoll";
import type { NewsArticle } from "@/lib/types";
import { MatchListSkeleton, EmptyState } from "@/components/states";
import { Newspaper } from "lucide-react";

interface NewsData {
  league: string;
  articles: NewsArticle[];
}

export default function MatchNews() {
  const news = usePoll<NewsData>("/api/news", 60000);
  const articles = news.data?.articles ?? [];

  return (
    <div className="space-y-3">
      {news.loading && !news.data ? (
        <MatchListSkeleton rows={3} />
      ) : articles.length === 0 ? (
        <EmptyState icon={<Newspaper className="h-6 w-6" strokeWidth={1.5} />} title="No news yet" subtitle="Stories about this competition will appear here." />
      ) : (
        articles.slice(0, 5).map((a, i) => (
          <Link key={a.id} href={`/news/${encodeURIComponent(a.id)}`} className="flex gap-4 bg-ink-2 hairline rounded-2xl p-4 hover:bg-ink-3 transition-colors">
            {a.images[0] ? (
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl">
                <Image src={a.images[0]} alt="" fill className="object-cover" unoptimized />
              </div>
            ) : (
              <div className="h-16 w-24 shrink-0 rounded-xl bg-ink-3" />
            )}
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm font-medium text-cream">{a.headline}</p>
              <p className="mt-1 text-[11px] text-soft">{a.author ?? "Touchline"}</p>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
