// ─────────────────────────────────────────────────────────────
// Touchline auth backend — local user store.
//
// A real, working backend: persists users + sessions to a JSON
// file so auth actually functions end-to-end (register → login →
// profile). The interfaces mirror what the Firebase (AI Studio)
// prompt expects, so this can be swapped to Firebase Auth later
// without changing the app routes.
//
// NOTE: demo/dev persistence. For production, replace the file
// store with Firebase Auth + Firestore (per AI_STUDIO_BUILD_PROMPT.md).
// ─────────────────────────────────────────────────────────────

import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");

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

interface StoredUser extends UserProfile {
  passwordHash: string;
  salt: string;
}

interface Session {
  token: string;
  uid: string;
  expiresAt: number;
}

function hashPassword(pw: string, salt: string): string {
  return crypto.createHmac("sha256", salt).update(pw).digest("hex");
}

async function ensureFile<T>(file: string, fallback: T): Promise<T> {
  try {
    await fs.access(file);
  } catch {
    await fs.mkdir(path.dirname(file), { recursive: true }).catch(() => {});
    await fs.writeFile(file, JSON.stringify(fallback), "utf8");
  }
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true }).catch(() => {});
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
}

async function loadUsers(): Promise<Record<string, StoredUser>> {
  return ensureFile(USERS_FILE, {} as Record<string, StoredUser>);
}
async function loadSessions(): Promise<Record<string, Session>> {
  return ensureFile(SESSIONS_FILE, {} as Record<string, Session>);
}

const SESSION_TTL = 30 * 24 * 60 * 60 * 1000; // 30 days

function toPublic(u: StoredUser): UserProfile {
  const { passwordHash, salt, ...rest } = u;
  return rest;
}

/** Register a new user. Returns the profile + a session token. */
export async function registerUser(input: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<{ ok: boolean; profile?: UserProfile; token?: string; error?: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (!input.password || input.password.length < 6) return { ok: false, error: "Password must be at least 6 characters." };

  const users = await loadUsers();
  if (users[email]) return { ok: false, error: "That email is already registered." };

  const salt = crypto.randomBytes(16).toString("hex");
  const uid = crypto.randomBytes(12).toString("hex");
  const now = Date.now();
  const user: StoredUser = {
    uid,
    email,
    displayName: input.displayName || null,
    photoURL: null,
    createdAt: now,
    onboarded: false,
    followingTeams: [],
    followingCompetitions: [],
    notifPrefs: { goals: true, kickoff: true, halftime: true, redcard: true, fulltime: true },
    theme: "dark",
    saveData: true,
    salt,
    passwordHash: hashPassword(input.password, salt),
  };
  users[email] = user;
  await writeJson(USERS_FILE, users);

  const token = await createSession(uid);
  return { ok: true, profile: toPublic(user), token };
}

/** Log in an existing user. */
export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ ok: boolean; profile?: UserProfile; token?: string; error?: string }> {
  const email = input.email.trim().toLowerCase();
  const users = await loadUsers();
  const user = users[email];
  if (!user) return { ok: false, error: "No account found with that email." };
  // store salt as first 16 hex chars of a 64-char hash prefix — keep simple:
  // recompute using a stable per-user salt stored alongside.
  const salt = user.salt;
  if (!salt || hashPassword(input.password, salt) !== user.passwordHash) {
    return { ok: false, error: "Incorrect email or password." };
  }
  const token = await createSession(user.uid);
  return { ok: true, profile: toPublic(user), token };
}

async function createSession(uid: string): Promise<string> {
  const token = crypto.randomBytes(24).toString("hex");
  const sessions = await loadSessions();
  sessions[token] = { token, uid, expiresAt: Date.now() + SESSION_TTL };
  await writeJson(SESSIONS_FILE, sessions);
  return token;
}

/** Resolve a session token → public profile. */
export async function getSessionUser(token?: string | null): Promise<UserProfile | null> {
  if (!token) return null;
  const sessions = await loadSessions();
  const s = sessions[token];
  if (!s || s.expiresAt < Date.now()) return null;
  const users = await loadUsers();
  const user = Object.values(users).find((u) => u.uid === s.uid);
  return user ? toPublic(user) : null;
}

export async function logoutSession(token?: string | null): Promise<void> {
  if (!token) return;
  const sessions = await loadSessions();
  delete sessions[token];
  await writeJson(SESSIONS_FILE, sessions);
}

/** Update a user's profile fields. */
export async function updateUser(
  uid: string,
  patch: Partial<Omit<UserProfile, "uid" | "email" | "createdAt">>,
): Promise<{ ok: boolean; profile?: UserProfile; error?: string }> {
  const users = await loadUsers();
  const entry = Object.values(users).find((u) => u.uid === uid);
  if (!entry) return { ok: false, error: "User not found." };
  const updated: StoredUser = { ...entry, ...patch, uid: entry.uid, email: entry.email, createdAt: entry.createdAt };
  users[entry.email] = updated;
  await writeJson(USERS_FILE, users);
  return { ok: true, profile: toPublic(updated) };
}
