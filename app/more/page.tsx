"use client";
import Link from "next/link";
import { Trophy, Shield, Heart, Settings, User, ShieldCheck, Bell, ChevronRight } from "lucide-react";

export default function MorePage() {
  const items = [
    { href: "/competitions", label: "Competitions", icon: Trophy },
    { href: "/teams", label: "Teams", icon: Shield },
    { href: "/favorites", label: "My Teams", icon: Heart },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/profile", label: "Profile", icon: User },
    { href: "/settings", label: "Settings", icon: Settings },
    { href: "/admin", label: "Admin", icon: ShieldCheck },
  ];
  return (
    <div className="animate-fade-in pt-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tightest text-cream mb-6">More</h1>
      <div className="rounded-2xl bg-ink-2 hairline overflow-hidden divide-y divide-line/60">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link key={it.href} href={it.href} className="flex items-center gap-3 px-5 py-4 hover:bg-ink-3 transition-colors">
              <Icon className="h-5 w-5 text-soft" strokeWidth={1.5} />
              <span className="text-sm text-cream">{it.label}</span>
              <ChevronRight className="ml-auto h-4 w-4 text-soft" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
