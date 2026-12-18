// Important dates: countdown, early-order nudge, and the rules for saving. Pure functions, no DOM.
import { dayDate, daysUntil } from '../../site/dates';

export interface DateItem { id: string; name: string; date: string }
export type Nudge = 'early' | 'soon' | 'now' | 'past';
export type Countdown = 'today' | 'one' | 'two' | 'few' | 'many' | 'past';
export type AddError = 'name' | 'date' | 'full';

export const MAX_DATES = 20;
export const NAME_MAX = 40;

/** How much time is left decides what to say: plenty of time, about a week, or order today. */
export function nudgeFor(days: number): Nudge {
  if (days < 0) return 'past';
  if (days <= 1) return 'now';
  if (days <= 6) return 'soon';
  return 'early';
}

export function countdownFor(days: number): Countdown {
  if (days < 0) return 'past';
  if (days === 0) return 'today';
  if (days === 1) return 'one';
  if (days === 2) return 'two';
  return days <= 10 ? 'few' : 'many';
}

/** Saved dates repeat every year: the next time this day comes, today included. 29 February falls on the 28th in short years. */
export function nextDate(iso: string, now: Date): string {
  if (!dayDate(iso) || (daysUntil(iso, now) ?? 0) >= 0) return iso;
  const [, mo, d] = iso.split('-');
  const inYear = (y: number) => {
    const day = `${y}-${mo}-${d}`;
    return dayDate(day) ? day : `${y}-02-28`;
  };
  const thisYear = inYear(now.getFullYear());
  return (daysUntil(thisYear, now) ?? 0) >= 0 ? thisYear : inYear(now.getFullYear() + 1);
}

export function cleanLabel(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}

/** Keeps only well-formed saved items, so junk in storage cannot break the list. */
export function sanitizeDates(raw: unknown): DateItem[] {
  if (!Array.isArray(raw)) return [];
  const out: DateItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { id, name, date } = item as Record<string, unknown>;
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    if (typeof name !== 'string' || !cleanLabel(name)) continue;
    if (typeof date !== 'string' || !dayDate(date)) continue;
    seen.add(id);
    out.push({ id, name: cleanLabel(name), date });
    if (out.length >= MAX_DATES) break;
  }
  return out;
}

export function addDate(list: DateItem[], rawName: string, rawDate: string, id: string): { list: DateItem[]; error?: AddError } {
  if (list.length >= MAX_DATES) return { list, error: 'full' };
  const name = cleanLabel(rawName);
  if (!name) return { list, error: 'name' };
  if (!dayDate(rawDate)) return { list, error: 'date' };
  return { list: [...list, { id, name, date: rawDate }] };
}

/** Coming days first, soonest first; days that have passed go last. */
export function sortDates(items: DateItem[], now: Date): DateItem[] {
  const past = (it: DateItem) => ((daysUntil(it.date, now) ?? 0) < 0 ? 1 : 0);
  return [...items].sort((a, b) => past(a) - past(b) || (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
}
