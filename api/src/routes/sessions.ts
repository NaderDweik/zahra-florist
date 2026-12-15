import { fail, ok, text, type Route } from '../http';
import { addDays, DAYS_AHEAD, itemById, localNow, openDays } from '../rules';
import { site } from '../site';
import { bookings } from '../store';

export const sessions: Route[] = [
  { method: 'GET', path: '/sessions', run: async () => ok({ items: site.items }) },
  {
    method: 'GET',
    path: '/sessions/free',
    run: async (req, { store, now }) => {
      const item = itemById(text(req.query.get('item')));
      if (!item) return fail(404, 'item', 'There is no session with this id.');
      const today = localNow(now).day;
      const taken = await bookings(store, { item: item.id, day: [today, addDays(today, DAYS_AHEAD)] });
      return ok({ item: item.id, places: item.places, days: openDays(item, taken, now) });
    },
  },
];
