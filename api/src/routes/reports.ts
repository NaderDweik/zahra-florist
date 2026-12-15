import { fail, ok, text, type Ctx, type Req, type Route } from '../http';
import { csv, report } from '../report';
import { addDays, localNow } from '../rules';
import { bookings } from '../store';

export const RANGES = [7, 14, 28];
/** The last n days, up to yesterday: today is not over yet. */
const range = ({ query }: Req, { now }: Ctx): [string, string] | null => {
  const n = Number(text(query.get('days')));
  const { day } = localNow(now);
  return RANGES.includes(n) ? [addDays(day, -n), addDays(day, -1)] : null;
};
export const reports: Route[] = [
  {
    method: 'GET',
    path: '/staff/report',
    staff: true,
    run: async (req, ctx) => {
      const r = range(req, ctx);
      if (!r) return fail(400, 'day', 'Pick 7, 14 or 28 days.');
      const [from, to] = r;
      const n = Number(req.query.get('days'));
      const [first, last] = [addDays(from, -n), addDays(to, -n)];
      const list = await bookings(ctx.store, { day: [first, to] });
      return ok({ from, to, now: report(list, from, to), before: list.some((b) => b.day <= last) ? report(list, first, last) : null });
    },
  },
  {
    method: 'GET',
    path: '/staff/report/file',
    staff: true,
    run: async (req, ctx) => {
      const r = range(req, ctx);
      if (!r) return fail(400, 'day', 'Pick 7, 14 or 28 days.');
      const list = (await bookings(ctx.store, { day: r })).sort((a, b) => `${a.day}${a.time}${a.code}`.localeCompare(`${b.day}${b.time}${b.code}`));
      return ok({ name: `sessions-${r[0]}-to-${r[1]}.csv`, text: csv(list) });
    },
  },
];
