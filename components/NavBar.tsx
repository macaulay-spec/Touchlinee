"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Bell, User } from "lucide-react";
import { motion } from "framer-motion";
import LiveDot from "./LiveDot";

const links = [
  { href: "/", label: "Home" },
  { href: "/live", label: "Live" },
  { href: "/matches", label: "Matches" },
  { href: "/competitions", label: "Competitions" },
  { href: "/teams", label: "Teams" },
  { href: "/news", label: "News" },
];

export default function NavBar({ hasLive }: { hasLive: boolean }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-ink/75 border-b border-line">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-baseline gap-0.5 group">
          <span className="text-[17px] font-bold tracking-tightest text-cream">TOUCHLINE</span>
          <span className="h-1.5 w-1.5 rounded-full bg-accent ml-1 group-hover:scale-125 transition-transform" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative px-3.5 py-2 text-sm font-medium rounded-full transition-colors ${
                  active ? "text-cream" : "text-soft hover:text-cream"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 bg-ink-3 hairline rounded-full"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative inline-flex items-center gap-1.5">
                  {l.label}
                  {l.href === "/live" && hasLive && <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse-dot" />}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/search" className="p-2.5 rounded-full text-soft hover:text-cream hover:bg-ink-3 transition-colors" aria-label="Search">
            <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>
          <Link href="/notifications" className="p-2.5 rounded-full text-soft hover:text-cream hover:bg-ink-3 transition-colors relative" aria-label="Notifications">
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.75} />
            {hasLive && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-live" />}
          </Link>
          <Link href="/profile" className="p-2.5 rounded-full text-soft hover:text-cream hover:bg-ink-3 transition-colors" aria-label="Profile">
            <User className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </header>
  );
}
