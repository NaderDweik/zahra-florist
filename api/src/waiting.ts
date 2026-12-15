// The waiting list: the moment a place opens, the first person in line gets it.
import type { Ctx } from './http';
import { queue } from './messages';
import { isOffered, itemById } from './rules';
import { takePlace } from './routes/bookings';
import type { Booking } from './store';

export interface Waiting { code: string; item: string; day: string; time: string; status: 'waiting' | 'placed' | 'left'; name: string; phone: string; lang: 'en' | 'ar'; created: string; hold: string | null }
type When = Pick<Waiting, 'item' | 'day' | 'time'>;

/** The key that lets one phone number wait only once for a time. */
export const holdOf = (w: Pick<Waiting, 'item' | 'day' | 'time' | 'phone'>) => `${w.item}|${w.day}|${w.time}|${w.phone}`;

export async function line({ store }: Ctx, { item, day, time }: When): Promise<Waiting[]> {
  const list = (await store.list('waiting', { item, day, time, status: 'waiting' })) as unknown as Waiting[];
  return list.sort((a, b) => a.created.localeCompare(b.created) || a.code.localeCompare(b.code));
}
/** Gives every open place at this time to the people waiting, first come first served. */
export async function fillFromLine(ctx: Ctx, when: When): Promise<Booking[]> {
  const item = itemById(when.item);
  const placed: Booking[] = [];
  if (!item || !isOffered(item, when.day, when.time, ctx.now)) return placed;
  for (const w of await line(ctx, when)) {
    // claimed first, so two places that open together never go to the same person
    if (!(await ctx.store.update('waiting', { code: w.code, status: 'waiting' }, { status: 'placed', hold: null }))) continue;
    const b = await takePlace(ctx, item.places, {
      code: w.code, item: w.item, day: w.day, time: w.time, status: 'booked', name: w.name, phone: w.phone, lang: w.lang, fils: item.fils, note: '', created: ctx.now.toISOString(),
    });
    if (!b) {
      await ctx.store.update('waiting', { code: w.code, status: 'placed' }, { status: 'waiting', hold: holdOf(w) });
      break; // full again
    }
    placed.push(b);
    await queue(ctx, 'placed', b);
  }
  return placed;
}
