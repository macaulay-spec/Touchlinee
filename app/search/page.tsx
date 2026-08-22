"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search as SearchIcon, X, Command } from "lucide-react";
import TeamLogo from "@/components/TeamLogo";
import { SkeletonBlock } from "@/components/states";
import type { Team, Match, Competition, NewsArticle, Player } from "@/lib/types";

interface Results {
  query: string;
  teams: Team[];
  players: Player[];
  matches: Match[];
  competitions: Competition[];
  news: NewsArticle[];
}

export default function SearchPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") setQ("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const t = q.trim();
    if (!t) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(t)}`);
        const j = await r.json();
        if (j.status) setResults(j.data);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(id);
  }, [q]);

  return (
    <div className="animate-fade-in pt-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-2 rounded-2xl bg-ink-2 hairline px-4 py-3 focus-within:ring-1 focus-within:ring-accent/40">
        <SearchIcon className="h-5 w-5 text-soft" strokeWidth={1.5} />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search teams, players, competitions, matches, news…"
          className="flex-1 bg-transparent text-cream placeholder:text-soft/70 outline-none text-[15px]"
        />
        <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-ink-3 px-1.5 py-0.5 text-[10px] text-soft">
          <Command className="h-3 w-3" /> K
        </span>
        {q && (
          <button onClick={() => setQ("")} className="text-soft hover:text-cream"><X className="h-4 w-4" /></button>
        )}
      </div>

      <div className="mt-6">
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} className="h-14 rounded-xl" />)}
          </div>
        )}

        {!loading && results && (
          <div className="space-y-6">
            {results.teams.length > 0 && (
              <ResultGroup label="Teams">
                {results.teams.map((t) => (
                  <Row key={t.id} href={`/teams/${t.id}`} onClick={() => router.push(`/teams/${t.id}`)}>
                    <TeamLogo src={t.logo} name={t.name} size={32} />
                    <span className="text-sm font-medium text-cream">{t.name}</span>
                    <span className="ml-auto text-xs text-soft">{t.abbreviation}</span>
                  </Row>
                ))}
              </ResultGroup>
            )}
            {results.players?.length > 0 && (
              <ResultGroup label="Players">
                {results.players.slice(0, 5).map((p, i) => (
                  <div key={`${p.id}-${i}`} className="flex items-center gap-3 px-4 py-3">
                    {p.logo ? <TeamLogo src={p.logo} name={p.name} size={32} /> : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-3 hairline text-xs text-soft">{p.name[0]}</span>}
                    <span className="text-sm font-medium text-cream">{p.name}</span>
                    {p.location && <span className="ml-auto text-xs text-soft">{p.location}</span>}
                  </div>
                ))}
              </ResultGroup>
            )}
            {results.competitions.length > 0 && (
              <ResultGroup label="Competitions">
                {results.competitions.map((c) => (
                  <Row key={c.key} href={`/competitions/${c.key}`} onClick={() => router.push(`/competitions/${c.key}`)}>
                    <span className="text-sm font-medium text-cream">{c.name}</span>
                    <span className="ml-auto text-xs text-soft">{c.country}</span>
                  </Row>
                ))}
              </ResultGroup>
            )}
            {results.matches.length > 0 && (
              <ResultGroup label="Matches">
                {results.matches.slice(0, 5).map((m) => (
                  <Row key={m.id} href={`/matches/${m.id}`} onClick={() => router.push(`/matches/${m.id}`)}>
                    <span className="text-sm text-cream">{m.homeTeam.name} <span className="text-soft">vs</span> {m.awayTeam.name}</span>
                  </Row>
                ))}
              </ResultGroup>
            )}
            {results.news.length > 0 && (
              <ResultGroup label="News">
                {results.news.slice(0, 3).map((n) => (
                  <Row key={n.id} href={`/news/${encodeURIComponent(n.id)}`} onClick={() => router.push(`/news/${encodeURIComponent(n.id)}`)}>
                    <span className="text-sm text-cream line-clamp-1">{n.headline}</span>
                  </Row>
                ))}
              </ResultGroup>
            )}
            {results.teams.length + results.players?.length + results.competitions.length + results.matches.length + results.news.length === 0 && (
              <p className="text-sm text-soft text-center py-8">No results for “{q}”.</p>
            )}
          </div>
        )}

        {!loading && !results && (
          <p className="text-sm text-soft/60 text-center py-8">
            Try “Arsenal”, “Premier League”, or “Chelsea vs Manchester City”.
          </p>
        )}
      </div>
    </div>
  );
}

function ResultGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-soft mb-2">{label}</h3>
      <div className="bg-ink-2 hairline rounded-2xl overflow-hidden divide-y divide-line/60">{children}</div>
    </div>
  );
}

function Row({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-3 px-4 py-3 hover:bg-ink-3 transition-colors">
      {children}
    </Link>
  );
}
