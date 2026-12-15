import { fail, ok, text, type Ctx, type Route } from '../http';
import { latin, lineOf, phoneOf } from '../input';
import { addDays, DAYS_AHEAD, localNow } from '../rules';
import { bookings, type Booking } from '../store';

/** How far back a guest's history goes. */
export const HISTORY_DAYS = 365;
export interface Card { phone: string; name: string; visits: number; missed: number; cancelled: number; fils: number; favourite: string; last: string; next: string }

export function cardFrom(list: Booking[], today: string): Card {
  const all = [...list].sort((a, b) => `${a.day}${a.time}`.localeCompare(`${b.day}${b.time}`));
  const came = all.filter((b) => b.status === 'done' || b.status === 'arrived');
  const times = new Map<string, number>();
  for (const b of came) times.set(b.item, (times.get(b.item) ?? 0) + 1);
  const newest = [...all].sort((a, b) => b.created.localeCompare(a.created))[0];
  return {
    phone: newest.phone, name: newest.name, visits: came.length,
    missed: all.filter((b) => b.status === 'noshow').length, cancelled: all.filter((b) => b.status === 'cancelled').length,
    fils: came.reduce((n, b) => n + b.fils, 0),
    favourite: [...times].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
    last: came.at(-1)?.day ?? '', next: all.find((b) => b.status === 'booked' && b.day >= today)?.day ?? '',
  };
}
const history = ({ store, now }: Ctx, phone?: string) => {
  const { day } = localNow(now);
  return bookings(store, { day: [addDays(day, -HISTORY_DAYS), addDays(day, DAYS_AHEAD)], ...(phone && { phone }) });
};
const plain = (s: string) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '');

export const cards: Route[] = [
  {
    method: 'GET',
    path: '/staff/guests',
    staff: true,
    run: async ({ query }, ctx) => {
      const q = plain(lineOf(text(query.get('q')), 60));
      const digits = latin(q).replace(/\D/g, '').replace(/^0+/, '');
      const byPhone = new Map<string, Booking[]>();
      for (const b of await history(ctx)) byPhone.set(b.phone, [...(byPhone.get(b.phone) ?? []), b]);
      const today = localNow(ctx.now).day;
      const found = [...byPhone.values()].filter((l) => !q || l.some((b) => plain(b.name).includes(q)) || (digits.length > 3 && l[0].phone.includes(digits))).map((l) => cardFrom(l, today));
      return ok({ guests: found.sort((a, b) => b.visits - a.visits || a.phone.localeCompare(b.phone)).slice(0, 30), total: found.length });
    },
  },
  {
    method: 'GET',
    path: '/staff/guest',
    staff: true,
    run: async ({ query }, ctx) => {
      const phone = `+${latin(text(query.get('phone'))).replace(/\D/g, '')}`;
      const list = await history(ctx, phone);
      if (!list.length) return fail(404, 'gone', 'There is no guest with this number.');
      const [note] = await ctx.store.list('cards', { phone });
      return ok({ guest: cardFrom(list, localNow(ctx.now).day), bookings: list.sort((a, b) => `${b.day}${b.time}`.localeCompare(`${a.day}${a.time}`)).slice(0, 20), note: note?.note ?? '', by: note?.by_whom ?? '', at: note?.at ?? '' });
    },
  },
  {
    method: 'POST',
    path: '/staff/guest/note',
    staff: true,
    run: async ({ body, staff }, { store, now }) => {
      const typed = text(body.phone);
      const phone = phoneOf(typed) || `+${typed.replace(/\D/g, '')}`;
      if (!(await bookings(store, { phone })).length) return fail(404, 'gone', 'There is no guest with this number.');
      const row = { note: lineOf(text(body.note), 500), by_whom: staff ?? '', at: now.toISOString() };
      if (!(await store.update('cards', { phone }, row)) && !(await store.insert('cards', { phone, ...row }))) await store.update('cards', { phone }, row);
      return ok({ phone, ...row });
    },
  },
];
