import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/**
 * All "day" logic uses YYYY-MM-DD strings in the user's IANA timezone.
 * Arithmetic on those strings goes through UTC so DST never shifts a day.
 */

export function safeTz(tz: string | null | undefined): string {
  if (!tz) return "UTC";
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

export function todayIn(tz: string, now = new Date()): string {
  return formatInTimeZone(now, safeTz(tz), "yyyy-MM-dd");
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday, for a YYYY-MM-DD string. */
export function weekday(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Monday of the week containing `date`. Weeks run Monday → Sunday. */
export function weekStartOf(date: string): string {
  const wd = weekday(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}

export function localParts(tz: string, now = new Date()) {
  const z = safeTz(tz);
  return {
    date: formatInTimeZone(now, z, "yyyy-MM-dd"),
    hour: Number(formatInTimeZone(now, z, "H")),
    minute: Number(formatInTimeZone(now, z, "m")),
    weekday: Number(formatInTimeZone(now, z, "i")) % 7, // ISO 1..7 → 0=Sun
  };
}

/** A wall-clock time ("HH:mm") on a local date → the real instant. */
export function zonedInstant(date: string, hhmm: string, tz: string): Date {
  return fromZonedTime(`${date}T${hhmm}:00`, safeTz(tz));
}

/** "SATURDAY, 29 NOVEMBER" style eyebrow for the Today screen. */
export function eyebrowDate(tz: string, now = new Date()): string {
  return formatInTimeZone(now, safeTz(tz), "EEEE, d MMMM");
}

export function prettyDate(date: string): string {
  return formatInTimeZone(new Date(`${date}T12:00:00Z`), "UTC", "d MMM");
}
