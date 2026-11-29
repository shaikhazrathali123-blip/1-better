/**
 * MVP feature switches.
 *
 * CRON_JOBS is off for the MVP (Vercel Hobby only allows daily crons). With it off:
 * - the /api/cron/* routes return 404 and vercel.json registers no crons
 * - habit reminder UI is hidden (reminders could never fire)
 * - Daily Proof, the Sunday Wrapped push, the embers nudge and the social digest
 *   simply never trigger. Streaks still recompute on page load, and Weekly
 *   Wrapped still builds on demand when opened.
 *
 * To re-enable: set this to true and restore the "crons" block in vercel.json
 * (see the Deploy section of README.md).
 */
export const FEATURES = {
  CRON_JOBS: false,
} as const;
