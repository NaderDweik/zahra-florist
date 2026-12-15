import { addDays, isOffered } from '../../api/src/rules';
import { site } from '../../api/src/site';
import { NOW } from './stores';

/** The n-th time that can be booked for the first session with more than one place, at least two days ahead. */
export function firstTime(n = 0) {
  const item = site.items.find((i) => i.places > 1)!;
  const all = Array.from({ length: 12 }, (_, i) => addDays('2027-03-05', i)).flatMap((day) => item.times.filter((t) => isOffered(item, day, t, NOW)).map((time) => ({ item, day, time })));
  return all[n];
}
export const guest = (i: number, n = 0) => {
  const { item, day, time } = firstTime(n);
  return { item: item.id, day, time, name: `Guest ${i}`, phone: `0790000${String(i).padStart(3, '0')}`, lang: 'en' };
};
