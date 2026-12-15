import type { Activity } from '../../../api/src/activity';
import { fill, isolate } from '../sessions/format';
import type { en } from './strings';

/** One change in words. */
export function sentence(a: Pick<Activity, 'what' | 'about' | 'detail'>, s: typeof en): string {
  const about = a.about ? isolate(a.about) : '';
  const [from, to] = a.detail.split('>').map((x) => (Object.hasOwn(s, x) ? s[x as keyof typeof en] : x));
  if (a.what === 'status') return fill(s.status, { about, from, to: to ?? '' });
  if (a.what === 'guest/note') return fill(s.note, { about });
  if (a.what === 'messages/prepare') return s.prepare;
  if (a.what === 'messages/sent') return fill(s.sent, { about });
  return fill(s.other, { what: a.what, about }).trim();
}
