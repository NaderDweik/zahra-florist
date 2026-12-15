import { fail, ok, text, type Ctx, type Req, type Res, type Route } from '../http';
import { codeOf, phoneOf } from '../input';
import { allow } from '../limit';
import { hoursUntil, isOffered, itemById } from '../rules';
import { bookingKey, same } from '../sign';
import { bookings, type Booking } from '../store';
import { fillFromLine, line, type Waiting } from '../waiting';
import { publicBooking } from './bookings';

/** Guests may move or cancel until this long before the start. */
export const CHANGE_HOURS = 3;
export const canChange = (b: Booking, now: Date) => b.status === 'booked' && hoursUntil(b.day, b.time, now) >= CHANGE_HOURS;
const view = (b: Booking, now: Date) => ({ booking: publicBooking(b), canChange: canChange(b, now) });

/** Someone still in line: the same shape as a booking, with their place. */
async function inLine(ctx: Ctx, where: { code: string; phone?: string }) {
  const [w] = (await ctx.store.list('waiting', { ...where, status: 'waiting' })) as unknown as Waiting[];
  if (!w) return null;
  const place = (await line(ctx, w)).findIndex((x) => x.code === w.code) + 1;
  const { code, item, day, time, name } = w;
  return { booking: { code, item, day, time, name, status: 'booked' as const, fils: itemById(item)?.fils ?? 0, note: '' }, canChange: false, waiting: true, place };
}

/** Finds the booking a signed link belongs to, or the refusal to send back. */
async function opened({ body }: Req, { store, secret }: Ctx): Promise<Booking | Res> {
  const code = codeOf(text(body.code));
  if (!code || !same(text(body.key), await bookingKey(secret, code))) return fail(403, 'link', 'This link is not valid.');
  const [b] = await bookings(store, { code });
  return b ?? fail(404, 'gone', 'This booking was not found.');
}
/** Runs a change on a booking that may still be changed. */
const change = (run: (b: Booking, req: Req, ctx: Ctx) => Promise<Res | null>) => async (req: Req, ctx: Ctx): Promise<Res> => {
  const b = await opened(req, ctx);
  if (!('code' in b)) return b;
  if (!canChange(b, ctx.now)) return fail(409, 'late', 'This booking can no longer be changed here.');
  const refused = await run(b, req, ctx);
  if (refused) return refused;
  return ok(view((await bookings(ctx.store, { code: b.code }))[0], ctx.now));
};

export async function movePlace({ store }: Ctx, b: Booking, places: number, day: string, time: string): Promise<'ok' | 'full' | 'changed'> {
  for (let seat = 1; seat <= places; seat++) {
    // only if nobody changed the booking in the meantime
    if (await store.update('bookings', { code: b.code, status: 'booked', day: b.day, time: b.time }, { day, time, seat })) return 'ok';
  }
  const [now] = await bookings(store, { code: b.code });
  return now && now.status === 'booked' && now.day === b.day && now.time === b.time ? 'full' : 'changed';
}

export const manage: Route[] = [
  {
    method: 'POST',
    path: '/bookings/find',
    run: async (req, ctx) => {
      if (!(await allow(ctx, 'find', req.client, 12, 15))) return fail(429, 'slow', 'Too many attempts.');
      const code = codeOf(text(req.body.code));
      const phone = phoneOf(text(req.body.phone));
      const [b] = code && phone ? await bookings(ctx.store, { code, phone }) : [];
      const w = !b && code && phone ? await inLine(ctx, { code, phone }) : null;
      if (w) return ok({ ...w, key: await bookingKey(ctx.secret, code) });
      // the same answer for a wrong code and a wrong number
      if (!b) return fail(404, 'nomatch', 'No booking has this code and phone number.');
      return ok({ ...view(b, ctx.now), key: await bookingKey(ctx.secret, b.code) });
    },
  },
  {
    method: 'POST',
    path: '/bookings/open',
    run: async (req, ctx) => {
      const b = await opened(req, ctx);
      if ('code' in b) return ok(view(b, ctx.now));
      const w = b.status === 404 ? await inLine(ctx, { code: codeOf(text(req.body.code)) }) : null;
      return w ? ok(w) : b;
    },
  },
  {
    method: 'POST',
    path: '/bookings/cancel',
    run: change(async (b, _req, ctx) => {
      const n = await ctx.store.update('bookings', { code: b.code, status: 'booked', day: b.day, time: b.time }, { status: 'cancelled', seat: null });
      if (!n) return fail(409, 'changed', 'This booking was changed in the meantime.');
      await fillFromLine(ctx, b);
      return null;
    }),
  },
  {
    method: 'POST',
    path: '/bookings/move',
    run: change(async (b, req, ctx) => {
      const item = itemById(b.item);
      const [day, time] = [text(req.body.day), text(req.body.time)];
      if (!item || !isOffered(item, day, time, ctx.now)) return fail(409, 'closed', 'This time can no longer be booked.');
      if (day === b.day && time === b.time) return null;
      if ((await bookings(ctx.store, { item: b.item, day, time, phone: b.phone })).some((x) => x.seat !== null)) return fail(409, 'twice', 'This phone number already has a place at this time.');
      const r = await movePlace(ctx, b, item.places, day, time);
      if (r !== 'ok') return fail(409, r, 'The booking could not be moved.');
      await fillFromLine(ctx, b);
      return null;
    }),
  },
];
