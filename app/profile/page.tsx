"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Settings, LogOut, Bell, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth/useAuth";
import { useFirebaseAuth } from "@/lib/firebase/auth";

export default function ProfilePage() {
  const router = useRouter();
  const { user: localUser, loading, refresh } = useAuth();
  const fb = useFirebaseAuth();
  const user = fb.user ?? localUser;
  const signedIn = !!user;

  useEffect(() => {
    if (!loading && !signedIn) router.replace("/auth?mode=signin");
  }, [loading, signedIn, router]);

  async function signOut() {
    if (fb.firebaseEnabled) await fb.signOut();
    else await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
    router.push("/onboarding");
  }

  if (loading || !user) return <div className="min-h-[60vh]" />;

  const initials = (user.displayName || user.email || "?").slice(0, 1).toUpperCase();
  const following = user.followingTeams?.length ?? 0;

  return (
    <div className="animate-fade-in pt-8 max-w-2xl mx-auto">
      <div className="flex flex-col items-center text-center mb-10">
        <div className="h-24 w-24 rounded-full bg-gradient-to-br from-ink-3 to-graphite hairline flex items-center justify-center mb-4">
          <span className="text-3xl font-bold text-soft">{initials}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tightest text-cream">{user.displayName ?? "Football Fan"}</h1>
        <p className="text-sm text-soft mt-1">{user.email}</p>
        <div className="flex gap-8 mt-6">
          <Stat n={following} label="Following" />
          <Stat n={user.followingCompetitions?.length ?? 0} label="Competitions" />
          <Stat n={1} label="Season" />
        </div>
      </div>

      <div className="rounded-2xl bg-ink-2 hairline overflow-hidden divide-y divide-line/60">
        <Link href="/favorites" className="flex items-center gap-3 px-5 py-4 hover:bg-ink-3 transition-colors">
          <Heart className="h-5 w-5 text-soft" strokeWidth={1.5} /> <span className="text-sm text-cream">My Teams</span>
          <ChevronRight className="ml-auto h-4 w-4 text-soft" />
        </Link>
        <Link href="/notifications" className="flex items-center gap-3 px-5 py-4 hover:bg-ink-3 transition-colors">
          <Bell className="h-5 w-5 text-soft" strokeWidth={1.5} /> <span className="text-sm text-cream">Notifications</span>
          <ChevronRight className="ml-auto h-4 w-4 text-soft" />
        </Link>
        <Link href="/settings" className="flex items-center gap-3 px-5 py-4 hover:bg-ink-3 transition-colors">
          <Settings className="h-5 w-5 text-soft" strokeWidth={1.5} /> <span className="text-sm text-cream">Settings</span>
          <ChevronRight className="ml-auto h-4 w-4 text-soft" />
        </Link>
        <button onClick={signOut} className="flex w-full items-center gap-3 px-5 py-4 hover:bg-ink-3 transition-colors text-left">
          <LogOut className="h-5 w-5 text-soft" strokeWidth={1.5} /> <span className="text-sm text-cream">Sign out</span>
        </button>
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-xl font-bold tabular text-cream">{n}</p>
      <p className="text-xs text-soft">{label}</p>
    </div>
  );
}
