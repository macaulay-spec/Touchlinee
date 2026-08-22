"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Radio, MapPin, Tv, ChevronLeft, Activity, Clock3, BarChart3, Users, Newspaper } from "lucide-react";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Match } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";
import AnimatedScore from "@/components/AnimatedScore";
import { ErrorState, SkeletonBlock } from "@/components/states";
import LiveDot from "@/components/LiveDot";
import MatchTimeline from "./MatchTimeline";
import MatchStats from "./MatchStats";
import MatchLineups from "./MatchLineups";
import MatchNews from "./MatchNews";

const tabs = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "stats", label: "Stats", icon: BarChart3 },
  { id: "lineups", label: "Lineups", icon: Users },
  { id: "news", label: "News", icon: Newspaper },
] as const;

type Tab = (typeof tabs)[number]["id"];

export default function MatchCenterClient({ id }: { id: string }) {
  const match = usePoll<Match>(`/api/matches/${id}`, 10000);
  const [tab, setTab] = useState<Tab>("overview");
  const [streamState, setStreamState] = useState<{ loading: boolean; available: boolean }>({ loading: true, available: false });

  // lazily check streaming availability once we have the match
  useEffect(() => {
    let active = true;
    fetch(`/api/streams/${id}`)
      .then((r) => r.json())
      .then((j) => active && setStreamState({ loading: false, available: !!j?.available }))
      .catch(() => active && setStreamState({ loading: false, available: false }));
    return () => {
      active = false;
    };
  }, [id]);

  if (match.error && !match.data) return <div className="pt-16"><ErrorState onRetry={() => window.location.reload()} /></div>;
  if (!match.data) {
    return (
      <div className="pt-8 space-y-4">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-40 w-full rounded-3xl" />
        <SkeletonBlock className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const m = match.data;
  const isLive = m.status.state === "in";
  const kickoff = m.kickoff ? new Date(m.kickoff).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div className="animate-fade-in pt-6">
      <Link href="/live" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors mb-6">
        <ChevronLeft className="h-4 w-4" /> Back
      </Link>

      {/* Score header */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-ink-2 hairline shadow-soft p-6 sm:p-10"
      >
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[120%] rounded-full bg-accent/[0.05] blur-[90px]" />
        <div className="relative flex flex-col items-center">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-soft mb-8">
            {m.competition.name}
            {isLive && <span className="ml-1"><LiveDot /></span>}
          </div>

          <div className="flex items-center justify-center gap-6 sm:gap-14 w-full">
            <div className="flex flex-col items-center gap-3 flex-1">
              <TeamLogo src={m.homeTeam.logo} name={m.homeTeam.name} size={64} className="sm:!h-24 sm:!w-24" />
              <span className="text-sm sm:text-base font-medium text-center">{m.homeTeam.name}</span>
            </div>

            <div className="flex flex-col items-center gap-2 min-w-[120px]">
              <div className="flex items-center gap-3 sm:gap-5">
                <AnimatedScore value={m.score.home} className="text-5xl sm:text-7xl font-bold tracking-tightest text-cream" />
                <span className="text-3xl sm:text-4xl text-soft/50">–</span>
                <AnimatedScore value={m.score.away} className="text-5xl sm:text-7xl font-bold tracking-tightest text-cream" />
              </div>
              {isLive ? (
                <span className="tabular text-sm font-semibold text-live">{m.status.clock || "Live"}</span>
              ) : m.status.state === "post" ? (
                <span className="tabular text-sm font-semibold text-soft">FT</span>
              ) : (
                <span className="tabular text-sm text-soft">{kickoff}</span>
              )}
            </div>

            <div className="flex flex-col items-center gap-3 flex-1">
              <TeamLogo src={m.awayTeam.logo} name={m.awayTeam.name} size={64} className="sm:!h-24 sm:!w-24" />
              <span className="text-sm sm:text-base font-medium text-center">{m.awayTeam.name}</span>
            </div>
          </div>

          {/* Watch live */}
          <div className="mt-10 w-full max-w-sm">
            {streamState.loading ? (
              <SkeletonBlock className="h-12 w-full rounded-full" />
            ) : streamState.available ? (
              <Link href={`/matches/${m.id}/watch`} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors">
                <Play className="h-4 w-4" fill="currentColor" /> Watch Live
              </Link>
            ) : (
              <div className="rounded-2xl border border-line bg-ink/60 p-4 text-center">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-cream">
                  <Radio className="h-4 w-4 text-soft" /> Live Match
                </div>
                <p className="mt-1 text-xs text-soft">
                  Streaming isn't available for this match. Follow the live timeline instead.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Meta */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-6 text-xs text-soft">
        {m.venue?.name && (
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" strokeWidth={1.5} /> {m.venue.name}</span>
        )}
        {m.broadcast?.length > 0 && (
          <span className="inline-flex items-center gap-1.5"><Tv className="h-3.5 w-3.5" strokeWidth={1.5} /> {m.broadcast.join(", ")}</span>
        )}
        {m.odds?.details && (
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> {m.odds.details}</span>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-8 flex gap-1 overflow-x-auto no-scrollbar border-b border-line">
        {tabs.map((t) => {
          const active = tab === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                active ? "text-cream" : "text-soft hover:text-cream"
              }`}
            >
              {active && <motion.span layoutId="match-tab" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent" />}
              <Icon className="h-4 w-4" strokeWidth={1.6} />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "overview" && <MatchOverview m={m} />}
            {tab === "timeline" && <MatchTimeline m={m} id={m.id} />}
            {tab === "stats" && <MatchStats m={m} id={m.id} />}
            {tab === "lineups" && <MatchLineups m={m} id={m.id} />}
            {tab === "news" && <MatchNews />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function MatchOverview({ m }: { m: Match }) {
  return (
    <div className="space-y-6">
      <div className="bg-ink-2 hairline rounded-3xl p-6">
        <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-soft mb-4">Match Facts</h3>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-soft">Competition</dt><dd className="text-cream font-medium">{m.competition.name}</dd></div>
          <div className="flex justify-between"><dt className="text-soft">Venue</dt><dd className="text-cream font-medium">{m.venue?.name ?? "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-soft">City</dt><dd className="text-cream font-medium">{m.venue?.city ?? "—"}</dd></div>
          <div className="flex justify-between"><dt className="text-soft">Status</dt><dd className="text-cream font-medium capitalize">{m.status.state}</dd></div>
        </dl>
      </div>

      {(m.homeTeam.record || m.awayTeam.record || m.homeTeam.form || m.awayTeam.form) && (
        <div className="bg-ink-2 hairline rounded-3xl p-6">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-soft mb-4">Form</h3>
          <div className="grid grid-cols-2 gap-4">
            <FormCard label={m.homeTeam.name} record={m.homeTeam.record} form={m.homeTeam.form} />
            <FormCard label={m.awayTeam.name} record={m.awayTeam.record} form={m.awayTeam.form} />
          </div>
        </div>
      )}

      {m.notes?.length > 0 && (
        <div className="bg-ink-2 hairline rounded-3xl p-6">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-soft mb-3">Notes</h3>
          <ul className="space-y-2">
            {m.notes.map((n, i) => (
              <li key={i} className="text-sm text-soft-2">{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FormCard({ label, record, form }: { label: string; record?: string | null; form?: string | null }) {
  return (
    <div className="rounded-2xl bg-ink-3 hairline p-4">
      <p className="text-sm font-medium text-cream truncate">{label}</p>
      {record && <p className="mt-2 text-sm text-soft tabular">{record}</p>}
      {form && (
        <div className="mt-2 flex gap-1">
          {form.split("").map((c, i) => (
            <span key={i} className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
              c === "W" ? "bg-ok/20 text-ok" : c === "D" ? "bg-soft/20 text-soft" : "bg-live/20 text-live"
            }`}>
              {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
