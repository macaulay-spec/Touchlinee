// ─────────────────────────────────────────────────────────────
// Firebase client — web SDK config.
//
// The web config (apiKey, authDomain, projectId, appId) is
// PUBLIC by design in Firebase — it identifies the app, it is not
// a secret, and is safe to ship to the browser.
//
// The sensitive credential (service-account JSON for the Admin SDK
// / Firestore server access) must NEVER go in NEXT_PUBLIC_* — it
// stays server-side (see lib/firebase/admin.ts).
// ─────────────────────────────────────────────────────────────

import { initializeApp, getApps, getApp } from "firebase/app";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

export function getFirebaseApp() {
  if (!getApps().length) {
    return initializeApp(firebaseConfig);
  }
  return getApp();
}
