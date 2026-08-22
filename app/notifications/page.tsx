"use client";
import { useEffect, useState } from "react";
import { Trophy, Bell, Clock3 } from "lucide-react";
import { EmptyState, MatchListSkeleton } from "@/components/states";
import { formatRelative } from "@/lib/format";
import { useFirebaseAuth } from "@/lib/firebase/auth";
import { getFirebaseApp } from "@/lib/firebase/client";
import { getFirestore, collection, query, where, orderBy, onSnapshot } from "firebase/firestore";

interface Notif {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export default function NotificationsPage() {
  const auth = useFirebaseAuth();
  const [notifs, setNotifs] = useState<Notif[] | null>(null);

  useEffect(() => {
    if (!auth.firebaseEnabled || !auth.firebaseUser) {
      // fallback to a welcome notice when Firebase not signed in/configured
      setNotifs([
        { id: "1", type: "match", title: "Tonight", body: "Arsenal vs Coventry City · Premier League kicks off at 20:00.", createdAt: new Date().toISOString(), read: false },
        { id: "2", type: "system", title: "Welcome to Touchline", body: "Follow your teams to get goal and kickoff alerts.", createdAt: new Date().toISOString(), read: false },
      ]);
      return;
    }
    try {
      const db = getFirestore(getFirebaseApp());
      const q = query(collection(db, "notifications"), where("uid", "==", auth.firebaseUser.uid), orderBy("createdAt", "desc"));
      const unsub = onSnapshot(q, (snap) => {
        const list: Notif[] = snap.docs.map((d) => {
          const d2 = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            type: String(d2.type ?? "system"),
            title: String(d2.title ?? "Touchline"),
            body: String(d2.body ?? ""),
            createdAt: String(d2.createdAt ?? new Date().toISOString()),
            read: !!d2.read,
          };
        });
        setNotifs(list);
      });
      return () => unsub();
    } catch {
      setNotifs([]);
    }
  }, [auth.firebaseEnabled, auth.firebaseUser]);

  const list = notifs ?? [];

  return (
    <div className="animate-fade-in pt-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tightest text-cream mb-6 flex items-center gap-3">
        Notifications <Bell className="h-6 w-6 text-soft" strokeWidth={1.5} />
      </h1>

      {notifs === null ? (
        <MatchListSkeleton rows={3} />
      ) : list.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" strokeWidth={1.5} />} title="No notifications" subtitle="You'll get goal, kickoff and card alerts for teams you follow." />
      ) : (
        <div className="rounded-2xl bg-ink-2 hairline overflow-hidden divide-y divide-line/60">
          {list.map((n) => (
            <div key={n.id} className="flex gap-4 px-5 py-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-3 hairline text-accent">
                {n.type === "match" ? <Trophy className="h-5 w-5" strokeWidth={1.5} /> : <Clock3 className="h-5 w-5" strokeWidth={1.5} />}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-cream">{n.title}</p>
                <p className="text-sm text-soft mt-0.5">{n.body}</p>
                <p className="text-[11px] text-soft/70 mt-1">{formatRelative(n.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
