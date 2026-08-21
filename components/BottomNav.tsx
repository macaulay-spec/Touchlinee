"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Radio, CalendarDays, Newspaper, MoreHorizontal } from "lucide-react";
import { motion } from "framer-motion";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/live", label: "Live", icon: Radio },
  { href: "/matches", label: "Matches", icon: CalendarDays },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/more", label: "More", icon: MoreHorizontal },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden">
      <div className="mx-3 mb-3 rounded-3xl bg-ink-2/90 backdrop-blur-xl hairline shadow-lift">
        <div className="flex items-center justify-around px-2 py-1.5">
          {items.map((it) => {
            const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
            const Icon = it.icon;
            return (
              <Link
                key={it.href}
                href={it.href}
                className="relative flex flex-col items-center gap-1 px-3 py-2 rounded-2xl"
              >
                {active && (
                  <motion.span
                    layoutId="bottom-pill"
                    className="absolute inset-0 rounded-2xl bg-ink-3"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon
                  className={`relative h-[21px] w-[21px] transition-colors ${
                    active ? "text-accent" : "text-soft"
                  }`}
                  strokeWidth={1.6}
                />
                <span className={`relative text-[10px] font-medium ${active ? "text-cream" : "text-soft"}`}>
                  {it.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
