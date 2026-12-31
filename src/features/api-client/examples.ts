// Example bookings for the demo: the same ones all day, spread over the last four weeks and the next two.
import { addDays, DAYS_AHEAD, hoursUntil, localNow, weekday } from '../../../api/src/rules';
import { site } from '../../../api/src/site';
import type { Booking, Row, TableName } from '../../../api/src/store';

export const PAST_DAYS = 28;
const people = [
  ['Example guest', 'ضيف تجريبي'], ['Salma (example)', 'سلمى (مثال)'], ['Yousef (example)', 'يوسف (مثال)'], ['Rana (example)', 'رنا (مثال)'],
  ['Tareq (example)', 'طارق (مثال)'], ['Huda (example)', 'هدى (مثال)'], ['Majd (example)', 'مجد (مثال)'], ['Lara (example)', 'لارا (مثال)'],
];
export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
};
let cache: { at: string; rows: Booking[] } | null = null;

export function exampleBookings(now: Date): Booking[] {
  const { day: today, time: clock } = localNow(now);
  const at = `${today} ${clock}`;
  if (cache?.at === at) return cache.rows;
  const rows: Booking[] = [];
  for (let d = -PAST_DAYS; d < DAYS_AHEAD; d++) {
    const day = addDays(today, d);
    for (const item of site.items) {
      if (!item.weekdays.includes(weekday(day))) continue;
      for (const time of item.times) {
        const h = hash(day + time + item.id);
        // later days are emptier, and now and then a time is full
        const part = h % 9 === 0 ? 1 : ((h >>> 4) % 80) / 100 * (d > 6 ? 0.5 : 1);
        const n = Math.min(item.places, Math.round(item.places * part));
        for (let seat = 1; seat <= n; seat++) {
          const k = hash(`${h}-${seat}`);
          const who = k % people.length;
          const lang = k % 3 === 0 ? 'en' : 'ar';
          const past = hoursUntil(day, time, now) < 0;
          rows.push({
            code: `${site.code}-X${h.toString(36).toUpperCase().padStart(7, '0')}${seat}`, item: item.id, day, time, seat,
            status: !past ? 'booked' : (k >>> 5) % 11 === 0 ? 'noshow' : 'done',
            name: people[who][lang === 'en' ? 0 : 1], phone: `+9627000000${String(10 + who)}`, lang, fils: item.fils, note: '', created: `${addDays(day, -3)}T09:00:00.000Z`,
          });
        }
      }
    }
  }
  cache = { at, rows };
  return rows;
}
export const examples = (now: Date) => (table: TableName): Row[] => (table === 'bookings' ? (exampleBookings(now) as unknown as Row[]) : []);
