import type { Activity } from '../activity';
import { ok, type Route } from '../http';
import { addDays, localNow } from '../rules';

export const LOG_DAYS = 30;
export const activity: Route[] = [
  {
    method: 'GET',
    path: '/staff/activity',
    staff: true,
    run: async (_req, { store, now }) => {
      const { day } = localNow(now);
      const list = (await store.list('activity', { day: [addDays(day, -LOG_DAYS), day] })) as unknown as Activity[];
      return ok({ activity: list.sort((a, b) => b.id.localeCompare(a.id)).slice(0, 200) });
    },
  },
];
