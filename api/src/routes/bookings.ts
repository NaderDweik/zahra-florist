import { fail, ok, text, type Ctx, type Route } from '../http';
import { lineOf, newCode, phoneOf } from '../input';
import { allow } from '../limit';
import { isOffered, itemById } from '../rules';
import { bookingKey } from '../sign';
import type { Booking } from '../store';
import { bookings as list } from '../store';

/** Puts a booking on the first free place. The unique key decides, so a place is never given twice. null when full. */
export async function takePlace({ store }: Ctx, places: number, b: Omit<Booking, 'seat'>): Promise<Booking | null> {
  const held = new Set((await list(store, { item: b.item, day: b.day, time: b.time })).map((x) => x.seat));
  for (let seat = 1; seat <= places; seat++) {
    if (held.has(seat)) continue;
    const row: Booking = { ...b, seat };
    if (await store.insert('bookings', { ...row })) return row;
  }
  return null;
}
/** What the guest may see of their own booking. */
export const publicBooking = ({ code, item, day, time, status, name, fils, note }: Booking) => ({ code, item, day, time, status, name, fils, note });

export const bookingRoutes: Route[] = [
  {
    method: 'POST',
    path: '/bookings',
    run: async ({ body, client }, ctx) => {
      const item = itemById(text(body.item));
      const [day, time] = [text(body.day), text(body.time)];
      if (!item) return fail(404, 'item', 'There is no session with this id.');
      const name = lineOf(text(body.name), 60);
      const phone = phoneOf(text(body.phone));
      if (name.length < 2) return fail(400, 'name', 'A name is needed.');
      if (!phone) return fail(400, 'phone', 'A valid phone number is needed.');
      if (!isOffered(item, day, time, ctx.now)) return fail(409, 'closed', 'This time can no longer be booked.');
      if (!(await allow(ctx, 'book', client, 10, 60))) return fail(429, 'slow', 'Too many bookings in a short time.');
      const same = await list(ctx.store, { item: item.id, day, time, phone });
      if (same.some((b) => b.seat !== null)) return fail(409, 'twice', 'This phone number already has a place at this time.');
      const booking = await takePlace(ctx, item.places, {
        code: newCode(), item: item.id, day, time, status: 'booked', name, phone, lang: body.lang === 'ar' ? 'ar' : 'en',
        fils: item.fils, note: lineOf(text(body.note), 200), created: ctx.now.toISOString(),
      });
      if (!booking) return fail(409, 'full', 'This time is full.');
      // two requests from one phone at the same moment can both pass the check above: the lower place keeps it, the other gives its place back
      const mine = (await list(ctx.store, { item: item.id, day, time, phone })).filter((b) => b.seat !== null);
      if (mine.some((b) => b.seat! < booking.seat!)) {
        await ctx.store.update('bookings', { code: booking.code }, { status: 'cancelled', seat: null });
        return fail(409, 'twice', 'This phone number already has a place at this time.');
      }
      return ok({ booking: publicBooking(booking), key: await bookingKey(ctx.secret, booking.code) }, 201);
    },
  },
];
