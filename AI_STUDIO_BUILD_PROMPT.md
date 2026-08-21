# Touchline — Google AI Studio Build Prompt

> **Paste everything below this line into Google AI Studio** to build Touchline's
> **Auth + Onboarding + Firebase backend** and the **football-data.org** provider,
> fully aligned with the existing app, its design language, and codebase.

---

## ROLE & CONTEXT

You are a senior full-stack engineer contributing to **Touchline**, a premium,
Apple-level-polished, football-first sports platform (Next.js 14 App Router +
TypeScript + Tailwind + Framer Motion + Lucide). A core version already exists and
works. **Your job is to ADD, not rewrite**:

1. **Onboarding → Authentication** (the screens currently marked as mockups): `/onboarding`, sign-up, sign-in, and "pick your teams / competitions" steps.
2. **The Firebase backend** that powers the currently-mocked screens: Profile, Notifications, Settings, Favorites/My Teams, and a "following" model.
3. **A football-data.org provider layer** that fills the data gaps ZST does not expose (standings, and as much match depth as possible).

Match the **existing design language exactly** (design tokens below). Do not invent a
new visual style. Read the existing files and extend them.

---

## EXISTING CODEBASE (read these first)

- Stack: Next.js 14 (App Router), TypeScript, Tailwind, Framer Motion, Lucide icons.
- Server data layer: `lib/zst/*` (server-only ZST client), `lib/normalize.ts`,
  `lib/cache.ts` (in-memory TTL + stale-while-revalidate), `lib/data/seed.ts`.
- Internal API routes live in `app/api/**` (e.g. `/api/live`, `/api/matches/[id]`,
  `/api/standings`, `/api/teams`, `/api/news`, `/api/search`, `/api/health`).
- Pages live in `app/**`; shared UI in `components/**`.
- App shell: `components/AppShell.tsx`, `components/NavBar.tsx`,
  `components/BottomNav.tsx` (mobile floating bottom nav), loading/empty/error
  states in `components/states.tsx`.
- Design reference images: `design/` folder (onboarding, auth, signup, profile,
  settings, favorites, notifications).

### Project structure (relevant parts)

```
app/
  onboarding/           ← BUILD (not present yet)
  auth/                 ← BUILD (sign in / sign up)
  favorites/            ← exists (mock → wire to Firebase)
  notifications/        ← exists (mock → wire to Firebase)
  profile/              ← exists (mock "Alex Johnson" → wire to Firebase)
  settings/             ← exists (toggles → wire to Firebase/local)
  api/
    zst  ...            ← existing
    auth/               ← BUILD (Firebase server routes)
    user/               ← BUILD (profile/favorites/notifications)
  lib/
    zst/                ← existing (do not break)
    af/                 ← BUILD (football-data.org provider)
lib/
  types.ts              ← normalized types (add User, Favorite, Notification)
```

---

## DESIGN LANGUAGE (MANDATORY — do not deviate)

**Brand:** Touchline — LIVE. BEAUTIFUL. INFORMATIVE. Premium, editorial, cinematic,
monochromatic, restrained. **Never** a generic dashboard / betting / template look.

**Design tokens (Tailwind config already has these):**
- Backgrounds: `ink #0a0a0b`, `ink-2 #111113`, `ink-3 #18181b`, `graphite #1f1f23`
- Borders: `line #26262b` (hairline), use `.hairline` utility (1px white/5 inset)
- Text: `cream #f5f5f6` (primary), `soft-2 #b0b0b8`, `soft #8a8a93`
- Accent (sparing): `accent #c6f24e` (lime), `accent-2 #d8ff7a`
- Status: `live #ff3b30` (subtle red, tiny pulse dot), `ok #30d158` (success green)
- Type: Inter/system-ui; **tight tracking on headings** (`tracking-tightest`),
  comfortable body, tabular numerals for scores/clocks (`tabular` utility).
- Shape: smooth corners (rounded-2xl/3xl), subtle shadows (`shadow-soft`, `shadow-lift`),
  generous whitespace, `grain` texture utility, restrained blur.
- Motion: Framer Motion — fast, subtle, spring-based. Page/panel transitions with
  `AnimatePresence`. Active tab pill via `layoutId`. Number transitions for scores.
- Icons: Lucide only, `strokeWidth={1.5}` thin.
- Buttons: primary = `bg-accent text-ink`, secondary = `bg-ink-3 hairline text-cream`.
- **Mobile-first.** Mobile uses the floating bottom nav; desktop uses top nav.

---

## PART A — ONBOARDING & AUTH

Build these screens as **new routes**. All styling per design tokens. Reference the
design images in `design/screen-onboarding.png`, `screen-auth.png`,
`screen-signup.png`, `screen-auth-dark.png`.

### 1. `/onboarding` (landing / splash)
- Centered `TOUCHLINE` wordmark (17px bold, tracking-tightest, cream) + thin accent
  dot. Tagline "Premium Football Intelligence".
- Subtle atmospheric gradient + `grain`, blurred stadium-light bokeh at bottom.
- Two buttons: primary **"Get Started"** (`bg-accent text-ink`), secondary
  **"Continue with Apple"** (sign in with Apple) / **"Continue with Google"**.
- A small "Already have an account? **Sign in**" link → `/auth?mode=signin`.

### 2. `/auth` (sign in & sign up, one route, `?mode=` switch)
- **Sign in:** "Welcome back" headline, Email + Password fields (subtle `line`
  borders, focus ring `accent/40`), primary "Sign in" button, "Forgot password?"
  link, divider "or", "Continue with Google" + "Continue with Apple".
- **Sign up:** "Create your account", Email, Password (with strength hint), full
  name, primary "Create account" button, social options.
- Client-side validation; show inline errors; **do not leak Firebase errors raw**
  (map to friendly messages, e.g. "That email is already registered").

### 3. Onboarding steps after sign-up (guided)
Build a stepper with progress dots:
- **Step: Pick your teams** — grid of circular team crests (from `/api/teams`),
  selectable chips with `accent` ring on selected. Preload ~8 popular teams.
- **Step: Follow competitions** — list of competitions (from `/api/competitions`)
  with a checkmark in `accent` when selected.
- Final step → "Finish" → create the user profile + following list in Firestore →
  redirect to `/`.

**Auth behavior:**
- Use **Firebase Auth** (email/password + Google + Apple where configured).
- Persist auth state; the app shell should show the user's avatar in the top-nav
  profile icon and hide the auth-only onboarding once signed in.
- A route guard: if a user tries `/`, `/live`, `/matches`, `/favorites` without a
  session, allow browsing but gate personal features (`/profile`, `/favorites`,
  `/notifications`, `/settings`) behind sign-in (redirect to `/auth`).

---

## PART B — FIREBASE BACKEND

### Setup (server-side admin SDK + client SDK)
- Install `firebase` (client) and `firebase-admin` (server).
- Config lives in `.env.local` as `FIREBASE_*` vars — **never** hardcode secrets,
  never expose the admin service account to the browser.
- Client uses Web SDK config (`FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`,
  `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, etc.).
- Server routes use the Admin SDK with a service-account credential file path
  (gitignored) to mint tokens / verify ID tokens.
- Follow the same pattern as the existing ZST server routes (`app/api/**` + `lib/**`).

### Data model (Firestore)
Add these to `lib/types.ts` (keep existing types intact):
```ts
export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
  onboarded: boolean;
  followingTeams: string[];      // team ids
  followingCompetitions: string[]; // competition keys
  notifPrefs: { goals: boolean; kickoff: boolean; halftime: boolean; redcard: boolean; fulltime: boolean; };
  theme: "dark" | "light" | "system";
  saveData: boolean;
}
export interface NotificationItem {
  id: string;
  uid: string;
  type: "goal" | "kickoff" | "halftime" | "redcard" | "fulltime" | "system" | "match";
  title: string;
  body: string;
  matchId?: string;
  read: boolean;
  createdAt: number;
}
export interface Favorite { uid: string; type: "team" | "competition"; id: string; addedAt: number; }
```

**Firestore collections:** `users/{uid}` (UserProfile), `notifications/{id}`,
`favorites/{uid}`. Use the user's UID as the doc id for `users`.

**Security rules** (provide a `firestore.rules`):
- `users/{uid}` readable/writable only by the owner (and admins).
- `notifications/{id}` readable by the owner.
- Block client writes to `users/{uid}` from anyone except the owner.
- Add a note that rules must be deployed via Firebase CLI.

### Server API routes to build
- `POST /api/auth/session` — exchange Firebase ID token for a session (verify with
  Admin SDK), return user profile (creating it on first run / marking `onboarded`).
- `GET /api/user` — return the current user's profile + notifications + favorites.
- `PATCH /api/user` — update profile (displayName, photoURL, notifPrefs, theme,
  saveData, onboarded).
- `POST /api/user/favorites` — add favorite (team or competition).
- `DELETE /api/user/favorites` — remove favorite.
- `POST /api/user/onboarding` — mark onboarding complete + save followed teams/competitions.
- `GET /api/notifications` — list the user's notifications.
- `POST /api/notifications/read` — mark as read.
- **Notification generation (server):** a small server job/route that, on live
  match events (goal/kickoff/HT/FT/red card), creates notifications for users who
  follow the relevant team/competition and have that `notifPrefs` toggle on. Since
  live events are provider-dependent, implement the model + a graceful no-op when
  event data is absent.

### Wire the mock screens (replace hardcoded data)
- **`/profile`** — read real profile from `/api/user`; replace "Alex Johnson" and
  the hardcoded counts (34 matches, 8 badges → compute or show real follow counts).
  Show the real avatar/initials. Sign out button actually signs out.
- **`/favorites`** — read/write favorites from Firestore (persist across sessions),
  not just localStorage. Support add/remove team & competition hearts.
- **`/notifications`** — render real notification items from Firestore; empty state
  stays. Provide a "Mark all read".
- **`/settings`** — persist appearance/notif/data toggles to the user profile
  (Firestore) when signed in; fall back to localStorage when signed out. Wire the
  **theme toggle to actually switch** dark/light/system (add a light-mode design
  consistent with the tokens — light backgrounds using soft gray, keep the lime
  accent).

---

## PART C — football-data.org PROVIDER (fills ZST data gaps)

### Setup
- Add `FOOTBALL_DATA_API_KEY` to `.env.local`. Base URL:
  `https://api.football-data.org/v4`. Auth header: `X-Auth-Token`.
- Create `lib/fd/client.ts` + `lib/fd/football.ts` mirroring the ZST provider
  pattern (server-only, TTL cache + stale-while-revalidate via `lib/cache.ts`,
  seed fallback, never expose the key).

### What to implement
- **Standings:** `GET /competitions/{code}/standings` (codes: `PL`, `BL1`, `SA`,
  `PD`, `FL1`, `CL`, `EL`, `DED`...). Map to the existing `Standing` type
  (position, team, played, points, W/D/L). **Wire this as a fallback/secondary
  source in `getStandings()`** so competition Tables populate reliably.
- **Match depth where available:** football-data.org v4 exposes match `score`,
  `status`, and in some cases `goals`/`scorers`. Where data exists, map goals into
  a minimal **timeline** (goal events with minute + scorer) and surface into the
  Match Center Timeline tab. If a given match has no event data, keep the existing
  graceful empty state.
- **Search teams/competitions:** football-data.org has team search — add it as a
  fallback in the global search (in addition to ZST's `/football/teams`).
- Keep the **provider decoupled** (spec §15–16): `lib/fd/*` must not know about the
  UI, and the UI must not know which provider a given datum came from.

### Where to hook in
- `getStandings()` in `lib/zst/football.ts` → try ZST, then football-data.org, then
  seed fallback.
- The global search `/api/search` → include football-data.org team results.
- The Match Center Timeline tab → render goal events when `fd` provides them.

---

## QUALITY BAR (all screens)

- Mobile + desktop responsive; loading/empty/error states everywhere
  (reuse `components/states.tsx`: `SkeletonBlock`, `EmptyState`, `ErrorState`).
- Real data or a designed empty state — **no fake data in production paths**.
- Smooth Framer Motion transitions; preserve layout on updates.
- Accessible: keyboard nav, focus states, semantic HTML, screen-reader labels,
  `aria-*` on toggles/buttons; not color-only communication.
- Security: **no Firebase/football-data.org secrets in the browser or client JS**;
  verify tokens server-side; sanitize all external text.
- Keep the existing ZST server routes and `lib/zst/*` fully intact and working.

## ACCEPTANCE CHECKLIST
- [ ] Onboarding + sign up/sign in flows work and redirect correctly.
- [ ] Google/Apple sign-in buttons (graceful if unconfigured in this env).
- [ ] Profile/Notifications/Favorites/Settings read & write real Firebase data.
- [ ] Theme toggle actually switches dark/light.
- [ ] Sign out clears the session and protects personal routes.
- [ ] Competition Table populates from football-data.org when key present, else
      graceful empty/seed state.
- [ ] No secrets leaked to the client; `.env*.local` gitignored.
- [ ] `npm run build` passes with no type errors.
