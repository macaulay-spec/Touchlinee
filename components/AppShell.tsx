"use client";
import { useEffect, useState } from "react";
import NavBar from "./NavBar";
import BottomNav from "./BottomNav";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [hasLive, setHasLive] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const r = await fetch("/api/live");
        const j = await r.json();
        if (active) setHasLive(!!j?.data?.liveMatches?.length);
      } catch {
        /* ignore */
      }
    };
    check();
    const id = setInterval(check, 20000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="min-h-screen bg-ink">
      <NavBar hasLive={hasLive} />
      <main className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-28 md:pb-16">{children}</main>
      <BottomNav />
    </div>
  );
}
