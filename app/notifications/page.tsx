"use client";
import { Trophy, Bell, Clock3 } from "lucide-react";
import { EmptyState } from "@/components/states";
import { formatRelative } from "@/lib/format";

// Notification feed. Real push/web-notification plumbing is not
// wired in this environment; this demonstrates the designed feed.
export default function NotificationsPage() {
  const notifications: Array<{ id: string; type: string; title: string; body: string; time: string }> = [
    { id: "1", type: "match", title: "Tonight", body: "Arsenal vs Coventry City · Premier League kicks off at 20:00.", time: "2026-08-21T09:00:00Z" },
    { id: "2", type: "system", title: "Welcome to Touchline", body: "Follow your teams to get goal and kickoff alerts.", time: "2026-08-21T08:00:00Z" },
  ];

  return (
    <div className="animate-fade-in pt-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tightest text-cream mb-6 flex items-center gap-3">
        Notifications <Bell className="h-6 w-6 text-soft" strokeWidth={1.5} />
      </h1>

      {notifications.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" strokeWidth={1.5} />} title="No notifications" subtitle="You'll get goal, kickoff and card alerts for teams you follow." />
      ) : (
        <div className="rounded-2xl bg-ink-2 hairline overflow-hidden divide-y divide-line/60">
          {notifications.map((n) => (
            <div key={n.id} className="flex gap-4 px-5 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-3 hairline text-accent">
                {n.type === "match" ? <Trophy className="h-5 w-5" strokeWidth={1.5} /> : <Clock3 className="h-5 w-5" strokeWidth={1.5} />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-cream">{n.title}</p>
                <p className="text-sm text-soft mt-0.5">{n.body}</p>
                <p className="text-[11px] text-soft/70 mt-1">{formatRelative(n.time)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
