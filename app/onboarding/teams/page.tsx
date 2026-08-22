"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import { usePoll } from "@/lib/hooks/usePoll";
import type { Team } from "@/lib/types";
import TeamLogo from "@/components/TeamLogo";
import { SkeletonBlock } from "@/components/states";
import { useFirebaseAuth } from "@/lib/firebase/auth";

interface TeamsData {
  teams: Team[];
}

const POPULAR = ["359", "364", "382", "363", "360", "367"]; // Arsenal, Liverpool, Man City, Chelsea, Man Utd, Spurs

export default function PickTeamsPage() {
  const router = useRouter();
  const auth = useFirebaseAuth();
  const teams = usePoll<TeamsData>("/api/teams?league=epl", 60000);
  const [selected, setSelected] = useState<string[]>([]);

  const list = (teams.data?.teams ?? []).length
    ? [...(teams.data?.teams ?? [])].sort((a, b) => {
        const pa = POPULAR.includes(a.id) ? 0 : 1;
        const pb = POPULAR.includes(b.id) ? 0 : 1;
        return pa - pb || a.name.localeCompare(b.name);
      })
    : [];

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function finish() {
    if (auth.firebaseEnabled) {
      await auth.updateProfile({ followingTeams: selected });
    } else {
      const r = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followingTeams: selected }),
      });
      await r.json();
    }
    router.push("/onboarding/competitions");
  }

  return (
    <div className="animate-fade-in mx-auto max-w-lg px-6 pt-10 pb-16">
      <Link href="/onboarding/signup" className="inline-flex items-center gap-1 text-sm text-soft hover:text-cream transition-colors">
        <ChevronLeft className="h-4 w-4" /> Back
      </Link>

      <div className="mt-6 flex gap-1.5">
        {[0, 1].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i === 0 ? "bg-accent" : "bg-graphite"}`} />
        ))}
      </div>

      <h1 className="mt-8 text-3xl font-bold tracking-tightest text-cream">Pick your teams</h1>
      <p className="mt-2 text-sm text-soft">Follow your clubs to get goals, kickoffs and results first.</p>

      {teams.loading && !teams.data ? (
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonBlock key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {list.map((t, i) => {
            const active = selected.includes(t.id);
            return (
              <motion.button
                key={t.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02, duration: 0.3 }}
                onClick={() => toggle(t.id)}
                className={`flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all ${
                  active ? "border-accent/60 bg-accent/5" : "border-line bg-ink-2"
                }`}
              >
                <TeamLogo src={t.logo} name={t.name} size={44} />
                <span className="text-xs font-medium text-cream text-center leading-tight">{t.shortName}</span>
              </motion.button>
            );
          })}
        </div>
      )}

      <button
        onClick={finish}
        disabled={!selected.length}
        className="mt-8 w-full rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-2 transition-colors disabled:opacity-50"
      >
        {selected.length ? `Continue with ${selected.length} team${selected.length > 1 ? "s" : ""}` : "Select at least one"}
      </button>
    </div>
  );
}
