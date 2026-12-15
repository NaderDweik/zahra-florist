// Who changed what at the desk. Written in one place for every staff change, so a new route cannot forget it.
import type { Ctx, Req } from './http';
import { lineOf } from './input';
import { localNow } from './rules';

export interface Activity { id: string; day: string; at: string; who: string; what: string; about: string; detail: string }
const short = (v: unknown) => (typeof v === 'string' ? lineOf(v, 60) : '');

/** The record of one staff change. A note's own words are left out: the log says that it changed, not what it says. */
export function entry({ path, body, staff }: Req, now: Date): Activity {
  const { day } = localNow(now);
  return {
    id: `${now.toISOString()}-${crypto.randomUUID().slice(0, 8)}`, day, at: now.toISOString(), who: staff ?? '',
    what: path.replace('/staff/', ''), about: short(body.code) || short(body.phone), detail: [short(body.from), short(body.to)].filter(Boolean).join('>'),
  };
}
export const record = ({ store, now }: Ctx, req: Req) => store.insert('activity', { ...entry(req, now) });
