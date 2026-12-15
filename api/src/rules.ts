// Dates, opening times and free places. Days and times are Amman time, which is UTC+3 all year.
import { site, type Item } from './site';
import type { Booking } from './store';

export const DAYS_AHEAD = 14;
/** Booking closes this long before the start. */
export const CLOSES_HOURS = 1;

export const localNow = (now: Date) => {
  const s = new Date(now.getTime() + 3 * 3600e3).toISOString();
  return { day: s.slice(0, 10), time: s.slice(11, 16) };
};
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** A real calendar day written as YYYY-MM-DD: 2027-02-30 is not one. */
export const isDay = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && addDays(s, 0) === s;
export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const hoursUntil = (day: string, time: string, now: Date) => (Date.parse(`${day}T${time}:00+03:00`) - now.getTime()) / 3600e3;

export const itemById = (id: string): Item | undefined => site.items.find((i) => i.id === id);
/** Is this a time people can still book? */
export const isOffered = (item: Item, day: string, time: string, now: Date) => {
  const today = localNow(now).day;
  return isDay(day) && day >= today && day < addDays(today, DAYS_AHEAD) && item.weekdays.includes(weekday(day)) && item.times.includes(time)
    && hoursUntil(day, time, now) >= CLOSES_HOURS;
};

export interface OpenTime { time: string; left: number }
export interface OpenDay { day: string; times: OpenTime[] }
export function openDays(item: Item, taken: Pick<Booking, 'item' | 'day' | 'time' | 'seat'>[], now: Date): OpenDay[] {
  const used = new Map<string, number>();
  for (const b of taken) if (b.item === item.id && b.seat !== null) used.set(b.day + b.time, (used.get(b.day + b.time) ?? 0) + 1);
  const today = localNow(now).day;
  return Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)).map((day) => ({
    day,
    times: item.times.filter((time) => isOffered(item, day, time, now))
      .map((time) => ({ time, left: Math.max(0, item.places - (used.get(day + time) ?? 0)) })),
  }));
}
