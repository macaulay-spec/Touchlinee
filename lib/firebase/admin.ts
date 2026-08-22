// ─────────────────────────────────────────────────────────────
// Firebase Admin SDK — SERVER-SIDE ONLY.
//
// Reads the service-account private key from .firebase/serviceAccount.json
// (gitignored). NEVER import this into a client component. Used for:
//   - verifying auth ID tokens server-side (real session security)
//   - writing notifications / reading Firestore from the server
//   - (future) sending push notifications via FCM
// ─────────────────────────────────────────────────────────────

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import * as fs from "fs";
import * as path from "path";

interface ServiceAccountFile {
  type?: string;
  project_id?: string;
  private_key_id?: string;
  private_key?: string;
  client_email?: string;
  client_id?: string;
  [k: string]: unknown;
}

const SERVICE_ACCOUNT_PATH = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || path.join(process.cwd(), ".firebase", "serviceAccount.json");

function loadServiceAccount(): ServiceAccountFile | null {
  try {
    if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) return null;
    return JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf8")) as ServiceAccountFile;
  } catch {
    return null;
  }
}

let adminReady = false;

export function getAdminApp() {
  if (!getApps().length) {
    const sa = loadServiceAccount();
    if (!sa) {
      adminReady = false;
      throw new Error("Firebase service account not found. Place it at .firebase/serviceAccount.json");
    }
    initializeApp({
      credential: cert({
        projectId: sa.project_id,
        clientEmail: sa.client_email,
        privateKey: sa.private_key?.replace(/\\n/g, "\n"),
      }),
      projectId: sa.project_id,
    });
  }
  adminReady = true;
  return getApps()[0];
}

/** True when the Admin SDK is usable (service account present). */
export function firebaseAdminEnabled(): boolean {
  try {
    const sa = loadServiceAccount();
    return !!sa && !!sa.client_email;
  } catch {
    return false;
  }
}

export function adminAuth() {
  return getAuth(getAdminApp());
}

export function adminDb() {
  return getFirestore(getAdminApp());
}

/** Verify a Firebase ID token server-side → uid (or null). */
export async function verifyIdToken(token: string): Promise<string | null> {
  try {
    const decoded = await adminAuth().verifyIdToken(token);
    return decoded.uid ?? null;
  } catch {
    return null;
  }
}
