import { checkPasscode, newSession } from '../auth';
import { fail, ok, text, type Route } from '../http';
import { lineOf } from '../input';
import { allow } from '../limit';
import { isOffered, itemById, localNow, weekday } from '../rules';
import { site } from '../site';
import { bookings } from '../store';

export const staff: Route[] = [
  {
    method: 'POST',
    path: '/staff/sign-in',
    run: async ({ body, client }, ctx) => {
      if (!(await allow(ctx, 'sign-in', client, 5, 15))) return fail(429, 'slow', 'Too many attempts.');
      const name = lineOf(text(body.name), 40);
      if (name.length < 2) return fail(400, 'name', 'A name is needed.');
      if (!(await checkPasscode(text(body.passcode).slice(0, 200), ctx.staffHash))) return fail(401, 'passcode', 'The passcode is not right.');
      return ok({ token: await newSession(ctx, name), name });
    },
  },
  {
    method: 'GET',
    path: '/staff/today',
    staff: true,
    run: async (_req, { store, now }) => {
      const { day, time } = localNow(now);
      const all = await bookings(store, { day });
      const held = all.filter((b) => b.seat !== null);
      const times = site.items.filter((i) => i.weekdays.includes(weekday(day)))
        .flatMap((i) => i.times.map((t) => ({ item: i.id, time: t, places: i.places, booked: held.filter((b) => b.item === i.id && b.time === t).length })))
        .sort((a, b) => a.time.localeCompare(b.time));
      return ok({
        day,
        guests: held.length,
        fils: held.filter((b) => b.status !== 'noshow').reduce((n, b) => n + b.fils, 0),
        cancelled: all.length - held.length,
        next: times.find((t) => t.time >= time)?.time ?? '',
        open: times.filter((t) => isOffered(itemById(t.item)!, day, t.time, now)).reduce((n, t) => n + t.places - t.booked, 0),
        times,
      });
    },
  },
];
