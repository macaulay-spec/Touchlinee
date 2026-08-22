import { NextRequest, NextResponse } from "next/server";
import { firebaseAdminEnabled, verifyIdToken, adminDb } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

// Exchange a Firebase ID token for a server session cookie.
// Uses Firebase Admin to verify the token (server-side, secure).
export async function POST(req: NextRequest) {
  if (!firebaseAdminEnabled()) {
    return NextResponse.json({ status: false, error: "Firebase admin not configured" }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const idToken = body?.idToken;
  if (!idToken) return NextResponse.json({ status: false, error: "Missing idToken" }, { status: 400 });

  const uid = await verifyIdToken(idToken);
  if (!uid) return NextResponse.json({ status: false, error: "Invalid token" }, { status: 401 });

  // Ensure a profile exists in Firestore.
  try {
    const db = adminDb();
    const ref = db.collection("users").doc(uid);
    const snap = await ref.get();
    if (!snap.exists) {
      const auth = (await import("firebase-admin/auth")).getAuth();
      const user = await auth.getUser(uid).catch(() => null);
      await ref.set({
        uid,
        email: user?.email ?? null,
        displayName: user?.displayName ?? null,
        photoURL: user?.photoURL ?? null,
        createdAt: Date.now(),
        onboarded: false,
        followingTeams: [],
        followingCompetitions: [],
        notifPrefs: { goals: true, kickoff: true, halftime: true, redcard: true, fulltime: true },
        theme: "dark",
        saveData: true,
      });
    }
  } catch {
    /* profile write best-effort */
  }

  const res = NextResponse.json({ status: true, authenticated: true, uid });
  res.cookies.set("token", idToken, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 14 });
  return res;
}

export async function DELETE(req: NextRequest) {
  const res = NextResponse.json({ status: true });
  res.cookies.set("token", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
