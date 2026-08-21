"use client";
import { useState } from "react";
import { Moon, Sun, Monitor, Bell, Database, Info } from "lucide-react";
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      role="switch"
      aria-checked={on}
      className={`relative h-7 w-12 rounded-full transition-colors ${on ? "bg-accent" : "bg-graphite"}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-ink transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

const notifOptions = [
  { id: "goals", label: "Goals" },
  { id: "kickoff", label: "Kickoff" },
  { id: "halftime", label: "Half time" },
  { id: "redcard", label: "Red cards" },
  { id: "fulltime", label: "Full time" },
];

export default function SettingsPage() {
  const [theme, setTheme] = useLocalStorage("tl:theme", "dark");
  const [notifs, setNotifs] = useLocalStorage<Record<string, boolean>>("tl:notifs", {
    goals: true, kickoff: true, halftime: true, redcard: true, fulltime: true,
  });
  const [saveData, setSaveData] = useLocalStorage("tl:saveData", true);

  return (
    <div className="animate-fade-in pt-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tightest text-cream mb-8">Settings</h1>

      <Section icon={<Moon className="h-4 w-4" />} title="Appearance">
        <div className="flex gap-2">
          {[
            { id: "dark", label: "Dark", icon: Moon },
            { id: "light", label: "Light", icon: Sun },
            { id: "system", label: "System", icon: Monitor },
          ].map((o) => {
            const active = theme === o.id;
            const Icon = o.icon;
            return (
              <button
                key={o.id}
                onClick={() => setTheme(o.id)}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                  active ? "bg-accent text-ink" : "bg-ink-3 hairline text-soft hover:text-cream"
                }`}
              >
                <Icon className="h-4 w-4" /> {o.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section icon={<Bell className="h-4 w-4" />} title="Notifications">
        <div className="space-y-1">
          {notifOptions.map((o) => (
            <div key={o.id} className="flex items-center justify-between py-2">
              <span className="text-sm text-soft-2">{o.label}</span>
              <Toggle on={!!notifs[o.id]} onChange={(v) => setNotifs({ ...notifs, [o.id]: v })} />
            </div>
          ))}
        </div>
      </Section>

      <Section icon={<Database className="h-4 w-4" />} title="Data">
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm text-soft-2">Save data</p>
            <p className="text-xs text-soft">Lower image quality on slower networks</p>
          </div>
          <Toggle on={saveData} onChange={setSaveData} />
        </div>
      </Section>

      <Section icon={<Info className="h-4 w-4" />} title="About">
        <p className="text-sm text-soft-2">Touchline v0.1.0</p>
        <p className="text-xs text-soft mt-1">Premium Football Intelligence · Powered by ZST LABS</p>
      </Section>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-soft mb-3">
        <span className="text-accent">{icon}</span> {title}
      </h2>
      <div className="rounded-2xl bg-ink-2 hairline px-5 py-4">{children}</div>
    </section>
  );
}
