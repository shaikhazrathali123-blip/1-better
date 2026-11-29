# 37x

> Get 1% better every day — how you look and how you feel.

A mobile-first habit PWA built on Atomic Habits: identity-based habits, habit stacking, the
2-minute rule and **never miss twice**. Two tracks (Glow and Vital), a living streak flame,
Daily Proof photos, a social Circle feed, the 1% curve and a Weekly Wrapped.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind · Framer Motion · vaul · MongoDB/Mongoose ·
custom Google OAuth (PKCE + `jose`) · Serwist PWA · Web Push · Cloudinary · Vercel Cron.

## Design language

The app is styled as a Japanese fashion editorial:

| Token | Colour | Meaning |
| --- | --- | --- |
| Sumi 墨 | `#0E0D0C` | Default dark theme (ink) |
| Washi 和紙 | `#F4EFE6` | Light theme (paper) |
| Shu 朱 | `#E2412B` → Beni `#B7282E` | The one action colour: energy, the flame |
| Kin 金 | `#E8B04B` | Achievement. All-done days and gold streaks (kintsugi idea: a comeback is a golden repair) |
| Glow | Ume `#D94A6A` → Sakura `#F0A58F` | Beauty and renewal |
| Vital | Matcha `#7FA650` → Aotake `#2F8A7A` | Health and calm growth |

- **Type:** Shippori Mincho for display (with the system Mincho for kanji), Inter for body, and
  wide-tracked uppercase kickers.
- **Layout:** each tab has a vertical kanji masthead (今日 · 仲間 · 成長 · 自分). Sections are
  numbered (`01 — Your votes`). The daily ring is an ensō dial, and the active tab is marked with a
  hinomaru dot.
- **Motion:** spring presets live in `lib/motion.ts`.
- **Living style guide:** `/design` (development only).

## Setup

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Google sign-in

1. Go to Google Cloud Console → **APIs & Services → Credentials → Create credentials → OAuth client ID**.
2. Choose **Web application**.
3. Under **Authorized redirect URIs**, add both of these. They must match exactly:
   - `http://localhost:3000/api/auth/google/callback`
   - `https://YOUR-DOMAIN/api/auth/google/callback`
4. Put the client ID and secret in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. Set `GOOGLE_REDIRECT_URI` for each environment.

The app never stores Google access or refresh tokens. It only verifies the ID token (signature,
`iss`, `aud`, `exp`, `email_verified`) and keeps a hashed session.

### 3. MongoDB Atlas

1. Create a cluster.
2. Add a database user and allow your IP (or `0.0.0.0/0` for Vercel).
3. Copy the connection string into `MONGODB_URI`.

Indexes, including the TTL index on sessions, are declared on the Mongoose models.

### 4. Web Push (VAPID)

```bash
npx web-push generate-vapid-keys
```

Put the public key in `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and the private key in `VAPID_PRIVATE_KEY`.
Set `VAPID_SUBJECT` to a `mailto:` address.

On iOS, push only works once the app has been added to the Home Screen (iOS 16.4+).

### 5. Cloudinary

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Daily Proof photos
are compressed in the browser (max 1080px, JPEG 0.8) and uploaded directly with a signed request.
Only the URL is stored.

### 6. Seed demo data

```bash
npm run seed
```

This creates 15 demo users with real check-in history, streaks and badges, 40 feed posts, follows
and reactions. The 12 preset habits live in `lib/presets.ts`. You can re-run it safely: it only
replaces demo users.

### 7. Run

```bash
npm run dev      # http://localhost:3000 (service worker disabled in dev)
npm run build && npm start   # production build with the PWA
```

## Deploy (Vercel)

1. Import the repo into Vercel.
2. Add every variable from `.env.example`, including a long random `CRON_SECRET`.
3. **MVP: cron jobs are disabled** (`FEATURES.CRON_JOBS = false` in `lib/features.ts`). The cron
   routes return 404, reminder UI is hidden, and `vercel.json` registers no crons. To turn them back on,
   flip the flag and add this to `vercel.json`:

   ```json
   "crons": [
     { "path": "/api/cron/daily-proof", "schedule": "*/15 * * * *" },
     { "path": "/api/cron/reminders", "schedule": "*/15 * * * *" },
     { "path": "/api/cron/streaks", "schedule": "5 * * * *" },
     { "path": "/api/cron/wrapped", "schedule": "10 * * * 0" },
     { "path": "/api/cron/social-digest", "schedule": "0 * * * *" }
   ]
   ```

   Vercel sends `Authorization: Bearer $CRON_SECRET` automatically:

| Route | Schedule | Job |
| --- | --- | --- |
| `/api/cron/daily-proof` | every 15 min | Schedule each user's random 09:00–21:00 "Prove it." and send due ones |
| `/api/cron/reminders` | every 15 min | Habit reminders, once per day, skipped if already done |
| `/api/cron/streaks` | hourly | Never-miss-twice check when a user's local day ends |
| `/api/cron/wrapped` | hourly on Sundays | Build Weekly Wrapped at 18:00 local time and push "Your week is ready ✨" |
| `/api/cron/social-digest` | hourly | At 20:00 local, roll the day's cheers and replies into one push |

Sub-daily cron schedules need a Vercel **Pro** plan. On Hobby, trigger these routes from an
external scheduler with the same bearer token.

## How the core rules work

- **A day counts** when at least one habit is done (the full version or the 2-minute version), in
  the user's timezone.
- **Never miss twice:** one missed day turns the flame to embers and keeps the streak. Two missed
  days in a row reset it. The streak is recomputed from check-ins, so it can't drift
  (`lib/streaks.ts`).
- **The 1% curve:** `1.01^days` vs `0.99^days`, where days = total days shown up.
- **Identity levels:** Seed → Sprout (7) → Builder (30) → Compounder (60) → Legend (100) → Legend ✦ (365).
- **Feed:** unlocks after your first vote of the day. Discover is ranked by recency plus the poster's
  consistency, never by looks. There are no public like or follower counts.

## Project map

```
app/(auth)/login         sign-in cover
app/(app)/*              Today · Circle (feed) · Growth (progress) · You · Wrapped · /u/[id]
app/onboarding           one question per screen → identity card reveal → install
app/api/auth/*           custom Google OAuth (PKCE) + logout
app/api/cron/*           daily-proof · reminders · streaks · wrapped
app/api/og/*             9:16 share card + Weekly Wrapped images (next/og)
app/sw.ts                Serwist service worker: app shell, offline page, push handlers
actions/                 Server Actions (zod-validated, ownership-checked)
lib/                     auth, db, dates (tz), streaks, curve, badges, push, feed, wrapped, motion
models/                  one Mongoose model per collection
components/              Flame, ProgressRing, HabitCard, IdentityCard, Curve, Heatmap, …
scripts/seed.ts          demo data
```

## Troubleshooting

**`querySrv EBADRESP` (or `ESERVFAIL`) when connecting to Atlas.** Some routers and phone
hotspots return SRV DNS answers that Node's resolver rejects, even though the browser and
`nslookup` work. `lib/dns-fallback.ts` detects this and retries the `mongodb+srv://` lookup through
public DNS (8.8.8.8 / 1.1.1.1), so it should fix itself; you'll see a one-line `[db]` warning in the
log. You can set the resolvers with `MONGODB_DNS_SERVERS=1.1.1.1,8.8.8.8`, or turn this off with
`MONGODB_DNS_SERVERS=off`. Alternatively, use Atlas's non-SRV "standard" connection string
(`mongodb://host1,host2,host3/?ssl=true&replicaSet=…&authSource=admin`).

**Build fails with `EINVAL readlink` / `ENOENT … .next`.** OneDrive is syncing the build folder.
Pause OneDrive or move the project out of the OneDrive folder, then delete `.next` and rebuild.
