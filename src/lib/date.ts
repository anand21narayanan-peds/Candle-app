/**
 * Everything in Candle is keyed on a plain `YYYY-MM-DD` day string in the
 * couple's own timezone, so "today" means the same thing on both phones even
 * when one of you is travelling.
 */

export function dayIn(timezone: string, when: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(when);
}

/** Days between two `YYYY-MM-DD` strings (b - a), calendar days, no DST drift. */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week `day` falls in. */
export function startOfWeek(day: string): string {
  const dow = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(day, -((dow + 6) % 7));
}

export function startOfMonth(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function startOfYear(day: string): string {
  return `${day.slice(0, 4)}-01-01`;
}

export function isValidDay(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00Z`));
}

export function formatDay(day: string, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...opts,
  }).format(new Date(`${day}T00:00:00Z`));
}

/** "2 minutes ago", "yesterday", "Mar 3" — for note and answer timestamps. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const diff = (now.getTime() - Date.parse(iso)) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 172_800) return "yesterday";
  if (diff < 604_800) return `${Math.floor(diff / 86_400)}d ago`;
  return formatDay(iso.slice(0, 10), { year: undefined });
}

/**
 * The next occurrence of an annual date (birthday, anniversary) relative to
 * `today`, returned as a day string.
 */
export function nextAnniversary(day: string, today: string): string {
  const [, month, date] = day.split("-");
  const year = Number(today.slice(0, 4));
  const thisYear = `${year}-${month}-${date}`;
  return daysBetween(today, thisYear) >= 0 ? thisYear : `${year + 1}-${month}-${date}`;
}
