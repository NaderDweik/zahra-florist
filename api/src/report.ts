// Figures for a range of days, worked out from the bookings.
import { addDays, weekday } from './rules';
import { site } from './site';
import type { Booking } from './store';

export interface Bar { key: string; guests: number; places: number }
export interface Report { guests: number; places: number; missed: number; finished: number; fils: number; items: Bar[]; weekdays: Bar[]; times: Bar[] }

export function report(list: Booking[], from: string, to: string): Report {
  const held = list.filter((b) => b.seat !== null && b.day >= from && b.day <= to);
  const bars = { items: new Map<string, Bar>(), weekdays: new Map<string, Bar>(), times: new Map<string, Bar>() };
  const add = (map: Map<string, Bar>, key: string, guests: number, places: number) => {
    const b = map.get(key) ?? { key, guests: 0, places: 0 };
    map.set(key, { key, guests: b.guests + guests, places: b.places + places });
  };
  const each = (item: string, day: string, time: string, guests: number, places: number) => {
    add(bars.items, item, guests, places);
    add(bars.weekdays, String(weekday(day)), guests, places);
    add(bars.times, time, guests, places);
  };
  for (let day = from; day <= to; day = addDays(day, 1)) for (const i of site.items) if (i.weekdays.includes(weekday(day))) for (const t of i.times) each(i.id, day, t, 0, i.places);
  for (const b of held) each(b.item, b.day, b.time, 1, 0);
  const missed = held.filter((b) => b.status === 'noshow').length;
  const came = held.filter((b) => b.status === 'done' || b.status === 'arrived');
  const sorted = (m: Map<string, Bar>) => [...m.values()].sort((a, b) => a.key.localeCompare(b.key));
  return {
    guests: held.length, places: [...bars.items.values()].reduce((n, b) => n + b.places, 0), missed, finished: missed + came.length,
    fils: came.reduce((n, b) => n + b.fils, 0),
    items: [...bars.items.values()].sort((a, b) => b.guests - a.guests), weekdays: sorted(bars.weekdays), times: sorted(bars.times),
  };
}
/** 0 to 100, and 0 when there is nothing to divide by. */
export const percent = (part: number, all: number) => (all > 0 ? Math.round((part / all) * 100) : 0);

/** A value for a spreadsheet. Text that a spreadsheet would run as a formula is made plain. */
const cell = (v: string | number) => {
  const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const csv = (list: Booking[]) => `﻿${[['code', 'day', 'time', 'session', 'status', 'name', 'phone', 'price_jod', 'note'],
  ...list.map((b) => [b.code, b.day, b.time, site.items.find((i) => i.id === b.item)?.name.en ?? b.item, b.status, b.name, b.phone, (b.fils / 1000).toFixed(3), b.note])]
  .map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
