import { fail, ok, text, type Route } from '../http';
import { codeOf, lineOf, newCode, phoneOf } from '../input';
import { allow } from '../limit';
import { addDays, DAYS_AHEAD, isOffered, itemById, localNow } from '../rules';
import { bookingKey, same } from '../sign';
import { bookings } from '../store';
import { fillFromLine, holdOf, line, type Waiting } from '../waiting';

export const waiting: Route[] = [
  {
    method: 'POST',
    path: '/waiting',
    run: async ({ body, client }, ctx) => {
      const item = itemById(text(body.item));
      const [day, time] = [text(body.day), text(body.time)];
      if (!item) return fail(404, 'item', 'There is no session with this id.');
      const name = lineOf(text(body.name), 60);
      const phone = phoneOf(text(body.phone));
      if (name.length < 2) return fail(400, 'name', 'A name is needed.');
      if (!phone) return fail(400, 'phone', 'A valid phone number is needed.');
      if (!isOffered(item, day, time, ctx.now)) return fail(409, 'closed', 'This time can no longer be booked.');
      if (!(await allow(ctx, 'book', client, 10, 60))) return fail(429, 'slow', 'Too many attempts in a short time.');
      const held = (await bookings(ctx.store, { item: item.id, day, time })).filter((b) => b.seat !== null);
      const before = await line(ctx, { item: item.id, day, time });
      if ([...held, ...before].some((x) => x.phone === phone)) return fail(409, 'twice', 'This phone number is already on the list.');
      if (held.length < item.places) return fail(409, 'open', 'There is a free place, so it can be booked directly.');
      const code = newCode();
      const row: Waiting = { code, item: item.id, day, time, status: 'waiting', name, phone, lang: body.lang === 'ar' ? 'ar' : 'en', created: ctx.now.toISOString(), hold: null };
      row.hold = holdOf(row);
      // the key is taken when a double press already put this phone number in line
      if (!(await ctx.store.insert('waiting', { ...row }))) return fail(409, 'twice', 'This phone number is already on the list.');
      const when = { item: item.id, day, time };
      // a place may have opened while this request was running, and nobody would have been there to take it
      await fillFromLine(ctx, when);
      const place = (await line(ctx, when)).findIndex((x) => x.code === code) + 1;
      return ok({ code, place: place || 1, key: await bookingKey(ctx.secret, code) }, 201);
    },
  },
  {
    method: 'POST',
    path: '/waiting/leave',
    run: async ({ body }, { store, secret }) => {
      const code = codeOf(text(body.code));
      if (!code || !same(text(body.key), await bookingKey(secret, code))) return fail(403, 'link', 'This link is not valid.');
      return (await store.update('waiting', { code, status: 'waiting' }, { status: 'left', hold: null })) ? ok({ code }) : fail(409, 'changed', 'This place in line has changed.');
    },
  },
  {
    method: 'GET',
    path: '/staff/waiting',
    staff: true,
    run: async (_req, { store, now }) => {
      const today = localNow(now).day;
      const list = (await store.list('waiting', { status: 'waiting', day: [today, addDays(today, DAYS_AHEAD)] })) as unknown as Waiting[];
      return ok({ waiting: list.sort((a, b) => `${a.day}${a.time}${a.created}`.localeCompare(`${b.day}${b.time}${b.created}`)) });
    },
  },
];
