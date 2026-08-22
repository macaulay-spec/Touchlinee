"use client";
// ─────────────────────────────────────────────────────────────
// Firebase Auth + Firestore client hook.
// Works with just the web config (no service account needed).
// Falls back to the server /api/auth routes when Firebase is not
// configured, so the app never breaks.
// ─────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback } from "react";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { getFirestore, doc, setDoc, getDoc, updateDoc } from "firebase/firestore";
import { getIdToken as fbGetIdToken } from "firebase/auth";
import { getFirebaseApp } from "./client";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
  onboarded: boolean;
  followingTeams: string[];
  followingCompetitions: string[];
  notifPrefs: Record<string, boolean>;
  theme: "dark" | "light" | "system";
  saveData: boolean;
}

const FIREBASE_ENABLED = !!(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);

function defaultProfile(u: User): UserProfile {
  return {
    uid: u.uid,
    email: u.email ?? "",
    displayName: u.displayName ?? null,
    photoURL: u.photoURL ?? null,
    createdAt: (u.metadata?.creationTime ? new Date(u.metadata.creationTime).getTime() : Date.now()),
    onboarded: false,
    followingTeams: [],
    followingCompetitions: [],
    notifPrefs: { goals: true, kickoff: true, halftime: true, redcard: true, fulltime: true },
    theme: "dark",
    saveData: true,
  };
}

export function useFirebaseAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async (u: User) => {
    try {
      const app = getFirebaseApp();
      const db = getFirestore(app);
      const ref = doc(db, "users", u.uid);
      const snap = await getDoc(ref);
      const base = defaultProfile(u);
      if (snap.exists()) {
        setUser({ ...base, ...(snap.data() as Partial<UserProfile>) } as UserProfile);
      } else {
        await setDoc(ref, base);
        setUser(base);
      }
    } catch {
      // Firestore unavailable — fall back to the auth-only profile.
      setUser(defaultProfile(u));
    }
    // Establish a server session cookie so server routes (e.g. /api/notifications)
    // can authenticate via the Admin SDK. Best-effort; not required for client auth.
    try {
      const idToken = await fbGetIdToken(u);
      if (idToken) {
        await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
      }
    } catch {
      /* session best-effort */
    }
  }, []);

  useEffect(() => {
    if (!FIREBASE_ENABLED) {
      setLoading(false);
      return;
    }
    const app = getFirebaseApp();
    const auth = getAuth(app);
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      if (u) refreshProfile(u);
      else setUser(null);
      setLoading(false);
    });
    return () => unsub();
  }, [refreshProfile]);

  const signUp = useCallback(
    async (email: string, password: string, name?: string) => {
      if (!FIREBASE_ENABLED) throw new Error("Firebase not configured");
      const auth = getAuth(getFirebaseApp());
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name) await updateDoc(doc(getFirestore(getFirebaseApp()), "users", cred.user.uid), { displayName: name }).catch(() => {});
      await refreshProfile(cred.user);
      return cred.user;
    },
    [refreshProfile],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!FIREBASE_ENABLED) throw new Error("Firebase not configured");
      const auth = getAuth(getFirebaseApp());
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await refreshProfile(cred.user);
      return cred.user;
    },
    [refreshProfile],
  );

  const signInWithGoogle = useCallback(async () => {
    if (!FIREBASE_ENABLED) throw new Error("Firebase not configured");
    const auth = getAuth(getFirebaseApp());
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    await refreshProfile(cred.user);
    return cred.user;
  }, [refreshProfile]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      setUser((u) => (u ? { ...u, ...patch } : u));
      if (FIREBASE_ENABLED && firebaseUser) {
        const db = getFirestore(getFirebaseApp());
        const data: Record<string, unknown> = { ...patch };
        await updateDoc(doc(db, "users", firebaseUser.uid), data as never).catch(() => {});
      }
    },
    [firebaseUser],
  );

  const signOut = useCallback(async () => {
    if (FIREBASE_ENABLED) {
      try {
        await fbSignOut(getAuth(getFirebaseApp()));
      } catch {
        /* ignore */
      }
    }
    setUser(null);
    setFirebaseUser(null);
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!FIREBASE_ENABLED || !firebaseUser) return null;
    try {
      return await fbGetIdToken(firebaseUser);
    } catch {
      return null;
    }
  }, [firebaseUser]);

  return {
    user,
    firebaseUser,
    loading,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    updateProfile,
    getIdToken,
    firebaseEnabled: FIREBASE_ENABLED,
  };
}
