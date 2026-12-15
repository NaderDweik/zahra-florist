import { fail, ok, text, type Route } from '../http';
import { codeOf } from '../input';
import { hoursUntil, isDay, itemById, localNow } from '../rules';
import { bookings, type Booking, type Status } from '../store';
import { fillFromLine } from '../waiting';

/** Where a booking can go from each state. Every step can be taken back, apart from cancelling. */
export const steps: Record<Status, Status[]> = {
  booked: ['arrived', 'noshow', 'cancelled'],
  arrived: ['done', 'booked'],
  done: ['arrived'],
  noshow: ['booked'],
  cancelled: [],
};
/** A guest can arrive from the morning of the day on, and can only be missed once the session has started. */
export const tooEarly = (b: Pick<Booking, 'day' | 'time'>, to: Status, now: Date) =>
  ((to === 'arrived' || to === 'done') && b.day > localNow(now).day) || (to === 'noshow' && hoursUntil(b.day, b.time, now) > 0);

export const board: Route[] = [
  {
    method: 'GET',
    path: '/staff/day',
    staff: true,
    run: async ({ query }, { store, now }) => {
      const day = text(query.get('day')) || localNow(now).day;
      if (!isDay(day)) return fail(400, 'day', 'The day is not valid.');
      const list = (await bookings(store, { day })).sort((a, b) => a.time.localeCompare(b.time) || a.item.localeCompare(b.item) || (a.seat ?? 999) - (b.seat ?? 999));
      return ok({ day, bookings: list });
    },
  },
  {
    method: 'POST',
    path: '/staff/status',
    staff: true,
    run: async ({ body }, ctx) => {
      const { store, now } = ctx;
      const code = codeOf(text(body.code));
      const from = text(body.from) as Status;
      const to = text(body.to) as Status;
      if (!Object.hasOwn(steps, from) || !steps[from].includes(to)) return fail(400, 'step', 'This change is not possible.');
      const [b] = await bookings(store, { code });
      if (!b || !itemById(b.item)) return fail(404, 'gone', 'This booking was not found.');
      if (tooEarly(b, to, now)) return fail(409, 'early', 'It is too early for this change.');
      // only when it still is what this person sees, so two people never overwrite each other
      const n = await store.update('bookings', { code, status: from }, to === 'cancelled' ? { status: to, seat: null } : { status: to });
      if (!n) return fail(409, 'changed', 'Someone else changed this booking.');
      if (to === 'cancelled') await fillFromLine(ctx, b);
      return ok({ booking: (await bookings(store, { code }))[0] });
    },
  },
];
