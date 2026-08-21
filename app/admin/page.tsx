"use client";
import { usePoll } from "@/lib/hooks/usePoll";
import { SkeletonBlock } from "@/components/states";
import { ShieldCheck } from "lucide-react";

interface Health {
  source: string;
  base: string;
  checkedAt: number;
  latencyMs: number;
  cache: { entries: number; live: number; keys: string[] };
  services: Record<string, { status: string }>;
}

const dotColor: Record<string, string> = {
  HEALTHY: "bg-ok",
  STALE: "bg-accent",
  ERROR: "bg-live",
  PROVIDER_DEPENDENT: "bg-amber-400",
};

export default function AdminPage() {
  const health = usePoll<Health>("/api/health", 15000);

  return (
    <div className="animate-fade-in pt-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tightest text-cream mb-1 flex items-center gap-3">
        Admin <ShieldCheck className="h-7 w-7 text-accent" strokeWidth={1.5} />
      </h1>
      <p className="text-sm text-soft mb-8">API health & system diagnostics · hidden area</p>

      {!health.data ? (
        <div className="space-y-3">
          <SkeletonBlock className="h-16 w-full rounded-2xl" />
          <SkeletonBlock className="h-16 w-full rounded-2xl" />
          <SkeletonBlock className="h-40 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 mb-6">
            <Tile label="Latency" value={`${health.data.latencyMs}ms`} />
            <Tile label="Cache entries" value={String(health.data.cache.entries)} />
            <Tile label="Source" value={health.data.source} small />
          </div>

          <section className="rounded-2xl bg-ink-2 hairline p-5 mb-6">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-soft mb-4">API Health</h2>
            <div className="space-y-3">
              {Object.entries(health.data.services).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="text-sm capitalize text-soft-2">{k.replace(/([A-Z])/g, " $1")}</span>
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-cream">
                    <span className={`h-2 w-2 rounded-full ${dotColor[v.status] ?? "bg-soft"}`} />
                    {v.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-ink-2 hairline p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-soft mb-3">Cache keys</h2>
            {health.data.cache.keys.length === 0 ? (
              <p className="text-sm text-soft">Cache warming on first requests…</p>
            ) : (
              <ul className="space-y-1">
                {health.data.cache.keys.map((k) => (
                  <li key={k} className="text-xs font-mono text-soft truncate">{k}</li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-soft/60 mt-3">Base: {health.data.base}</p>
          </section>
        </>
      )}
    </div>
  );
}

function Tile({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="rounded-2xl bg-ink-2 hairline p-4">
      <p className="text-[11px] uppercase tracking-wide text-soft">{label}</p>
      <p className={`mt-1 font-semibold tabular text-cream ${small ? "text-lg" : "text-2xl"}`}>{value}</p>
    </div>
  );
}
