// Messages to guests. They are written here and wait in an outbox: the team, or a service added later, sends them.
import type { Ctx } from './http';
import { addDays, hoursUntil, itemById, localNow } from './rules';
import { site } from './site';
import { bookings, type Booking } from './store';

export type Kind = 'placed' | 'tomorrow' | 'soon';
export interface Message { booking: string; kind: Kind; day: string; time: string; phone: string; lang: 'en' | 'ar'; body: string; created: string; sent: string }

/** The reminder a booking should have by now: one on the day before, one shortly before the start. */
export function dueKind(b: Booking, now: Date): Kind | null {
  const h = hoursUntil(b.day, b.time, now);
  if (b.status !== 'booked' || h <= 0 || h > 24) return null;
  return h <= 3 ? 'soon' : 'tomorrow';
}
export function write(kind: Kind, b: Booking, now: Date): string {
  const ar = b.lang === 'ar';
  const what = itemById(b.item)?.name[b.lang] ?? b.item;
  const brand = site.name[b.lang];
  const today = b.day === localNow(now).day;
  const tomorrow = b.day === addDays(localNow(now).day, 1);
  const date = `${Number(b.day.slice(8))}/${Number(b.day.slice(5, 7))}`;
  const day = ar ? (today ? 'اليوم' : tomorrow ? 'غداً' : `يوم ${date}`) : today ? 'today' : tomorrow ? 'tomorrow' : `on ${date}`;
  if (kind === 'placed') {
    return ar ? `${brand}: توفّر مكان، وتم الحجز باسم ${b.name}. ${what}، ${day} الساعة ${b.time}. رمز الحجز ${b.code}. إذا لم يعد الوقت مناسباً يُرجى الإلغاء من الموقع.`
      : `${brand}: a place opened and you are booked, ${b.name}. ${what}, ${day} at ${b.time}. Code ${b.code}. If the time no longer suits you, please cancel on our website.`;
  }
  return ar ? `${brand}: تذكير للضيف ${b.name} بموعد ${what}، ${day} الساعة ${b.time}. رمز الحجز ${b.code}.`
    : `${brand}: a reminder for ${b.name}. ${what}, ${day} at ${b.time}. Code ${b.code}.`;
}
/** Puts a message in the outbox once. false when it is already there. */
export const queue = ({ store, now }: Ctx, kind: Kind, b: Booking) =>
  store.insert('outbox', { booking: b.code, kind, day: b.day, time: b.time, phone: b.phone, lang: b.lang, body: write(kind, b, now), created: now.toISOString(), sent: '' });

export async function prepareReminders(ctx: Ctx): Promise<number> {
  const { day } = localNow(ctx.now);
  let n = 0;
  for (const b of await bookings(ctx.store, { day: [day, addDays(day, 1)], status: 'booked' })) {
    const kind = dueKind(b, ctx.now);
    if (kind && (await queue(ctx, kind, b))) n++;
  }
  return n;
}
/** What is still worth sending: not sent, not started, and the booking still stands at that time. */
export async function unsent(ctx: Ctx): Promise<Message[]> {
  const { day } = localNow(ctx.now);
  const range: [string, string] = [day, addDays(day, 31)];
  const list = (await ctx.store.list('outbox', { sent: '', day: range })) as unknown as Message[];
  const live = new Set((await bookings(ctx.store, { day: range, status: 'booked' })).map((b) => `${b.code}|${b.day}|${b.time}`));
  return list.filter((m) => live.has(`${m.booking}|${m.day}|${m.time}`) && hoursUntil(m.day, m.time, ctx.now) > 0)
    .sort((a, b) => `${a.day}${a.time}${a.booking}`.localeCompare(`${b.day}${b.time}${b.booking}`));
}
