"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, Check } from "lucide-react";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Competition } from "@/lib/types";
import { CompetitionGlyph } from "@/components/CompetitionGlyph";
import { SkeletonBlock } from "@/components/states";
import { useFirebaseAuth } from "@/lib/firebase/auth";

interface CompetitionsData {
  competitions: Competition[];
}

export default function FollowCompetitionsPage() {
  const router = useRouter();
  const auth = useFirebaseAuth();
  const comps = usePoll<CompetitionsData>("/api/competitions", 60000);
  const [selected, setSelected] = useState<string[]>(["epl"]);

  const list = comps.data?.competitions ?? [];

  function toggle(key: string) {
    setSelected((s) => (s.includes(key) ? s.filter((x) => x !== key) : [...s, key]));
  }

  async function finish() {
    if (auth.firebaseEnabled) {
      await auth.updateProfile({ onboarded: true, followingCompetitions: selected });
    } else {
      const r = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onboarded: true, followingCompetitions: selected }),
      });
      await r.json();
    }
    router.push("/");
  }

  return (
    <div className="animate-fade-in mx-auto max-w-lg px-6 pt-10 pb-16">
      <Link href="/onboarding/teams" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </Link>

      <div className="mt-6 flex gap-1.5">
        {[0, 1].map((i) => (
          <span key={i} className="h-1 flex-1 rounded-full bg-accent" />
        ))}
      </div>

      <h1 className="mt-8 text-3xl font-bold tracking-tightest text-cream">Follow competitions</h1>
      <p className="mt-2 text-sm text-soft">Get news and fixtures from the leagues you care about.</p>

      {comps.loading && !comps.data ? (
        <div className="mt-8 space-y-3">{Array.from({ length: 6 }).map((_, i) => <SkeletonBlock key={i} className="h-14 rounded-2xl" />)}</div>
      ) : (
        <div className="mt-8 space-y-2">
          {list.map((c) => {
            const active = selected.includes(c.key);
            return (
              <button
                key={c.key}
                onClick={() => toggle(c.key)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
                  active ? "border-accent/60 bg-accent/5" : "border-line bg-ink-2"
                }`}
              >
                <CompetitionGlyph name={c.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-cream truncate">{c.name}</p>
                  <p className="text-xs text-soft">{c.country}</p>
                </div>
                <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${active ? "border-accent bg-accent text-ink" : "border-graphite"}`}>
                  {active && <Check className="h-4 w-4" strokeWidth={2.5} />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <button
        onClick={finish}
        className="mt-8 w-full rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors"
      >
        Finish
      </button>
    </div>
  );
}
