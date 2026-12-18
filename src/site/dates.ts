// Calendar-day helpers shared by the features. Dates are YYYY-MM-DD in local time. Never use toISOString() for a day.
export const DAY_MS = 86_400_000;

/** Local midnight of an ISO calendar day plus some days, or null when the text is not a real date. */
export function dayDate(iso: string, offset = 0): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const check = new Date(y, mo, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo || check.getDate() !== d) return null;
  return new Date(y, mo, d + offset);
}

/** Whole calendar days from today to the given day: 0 is today, negative is the past. Null for a bad date. */
export function daysUntil(iso: string, now: Date): number | null {
  const day = dayDate(iso);
  if (!day) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((day.getTime() - today.getTime()) / DAY_MS);
}
