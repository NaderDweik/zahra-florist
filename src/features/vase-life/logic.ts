// Bouquet care timer: expected vase life from the stems, the day count from delivery, and the day-by-day plan.
// Pure functions, no DOM. Dates are calendar days in local time, never toISOString().

export type Counts = Record<string, number>;
export interface Range { low: number; high: number }
export type Task = 'setup' | 'water' | 'top' | 'check';
export type Phase = 'before' | 'active' | 'over';

const DAY_MS = 86_400_000;

// Typical days in water for each stem, as general guidance. Real life depends on the flowers and the home.
export const VASE_DAYS: Record<string, Range> = {
  rose: { low: 7, high: 10 },
  peony: { low: 5, high: 7 },
  ranunculus: { low: 5, high: 7 },
  tulip: { low: 5, high: 7 },
  lily: { low: 7, high: 10 },
  eucalyptus: { low: 14, high: 21 },
  gypsophila: { low: 7, high: 10 },
};

/** Expected vase life of a bouquet made of these stem counts. The shortest-lived stems set the pace. Null when no known stems. */
export function vaseLife(bouquets: Counts[]): Range | null {
  const ids = new Set<string>();
  for (const b of bouquets) {
    for (const [id, n] of Object.entries(b)) {
      if (n > 0 && Object.hasOwn(VASE_DAYS, id)) ids.add(id);
    }
  }
  if (ids.size === 0) return null;
  const ranges = [...ids].map((id) => VASE_DAYS[id]);
  return { low: Math.min(...ranges.map((r) => r.low)), high: Math.min(...ranges.map((r) => r.high)) };
}

/** Local midnight of an ISO calendar day (YYYY-MM-DD) plus some days, or null when the text is not a real date. */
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

/** Day 1 is the start day. Zero or less means the bouquet has not arrived yet. */
export function careDay(startIso: string, now: Date): number | null {
  const start = dayDate(startIso);
  if (!start) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - start.getTime()) / DAY_MS) + 1;
}

export function phaseFor(day: number, range: Range): Phase {
  if (day < 1) return 'before';
  if (day > range.high) return 'over';
  return 'active';
}

/** Tasks for one day: set up on day 1, change the water on even days, top up on odd days, and check for faded flowers from the low end of the range. */
export function tasksFor(day: number, low: number): Task[] {
  if (day === 1) return ['setup'];
  const tasks: Task[] = day % 2 === 0 ? ['water'] : ['top'];
  if (day >= low) tasks.push('check');
  return tasks;
}

export function plan(range: Range): { day: number; tasks: Task[] }[] {
  return Array.from({ length: range.high }, (_, i) => ({ day: i + 1, tasks: tasksFor(i + 1, range.low) }));
}

/** Arabic counts use one word for 3 to 10 and another from 11 on. */
export const unitFor = (high: number, units: { few: string; many: string }) => (high >= 11 ? units.many : units.few);
