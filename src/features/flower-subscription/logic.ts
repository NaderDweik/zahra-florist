// Flower subscription: the same bouquet every week or fortnight, with skips, a pause and received marks. Pure, no DOM.
import { dayDate, daysUntil, DAY_MS } from '../../site/dates';
import { stems, type Lang } from '../../site/content';
import { MIN_STEMS, MAX_STEMS, isoDay, stemCount, type Counts } from '../../site/logic';
import { readDraft, type Bouquet } from '../digital-bouquet/logic';
import { inBloom } from '../season-calendar/logic';

export const STORE = 'zahra-florist:subscription';
export const START_AHEAD = 90;   // the first delivery is at most this many days away
export const PAUSE_MAX = 84;     // a pause runs at most twelve weeks
export const LIST_COUNT = 8;     // upcoming deliveries shown
export const PAST_COUNT = 4;     // recent deliveries shown for marking
const MAX_DELIVERIES = 600;      // a schedule never generates more than this

export type Every = 7 | 14;
export type State = 'due' | 'skipped' | 'paused' | 'received' | 'past';
export interface Subscription {
  every: Every;
  start: string;
  stems: Counts;
  wrap: string;
  skips: string[];
  pauseUntil: string | null;
  received: string[];
}
export type SetupError = 'date' | 'early' | 'late' | 'empty';
export type Result<T> = { ok: true; value: T } | { ok: false; why: SetupError };

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isIso = (v: unknown): v is string => typeof v === 'string' && ISO.test(v) && dayDate(v) !== null;

/** Whole days from the first delivery to a day. Negative or not a multiple of the rhythm means not a delivery. */
function stepOf(sub: Pick<Subscription, 'start' | 'every'>, day: string): number | null {
  const a = dayDate(sub.start);
  const b = dayDate(day);
  if (!a || !b) return null;
  const diff = Math.round((b.getTime() - a.getTime()) / DAY_MS);
  return diff >= 0 && diff % sub.every === 0 ? diff / sub.every : null;
}

export const isDelivery = (sub: Subscription, day: string) => stepOf(sub, day) !== null;

/** Every delivery day from the first one, in order, capped. */
export function deliveryDays(sub: Subscription): string[] {
  const first = dayDate(sub.start);
  if (!first) return [];
  const out: string[] = [];
  for (let k = 0; k < MAX_DELIVERIES; k++) out.push(isoDay(new Date(first.getFullYear(), first.getMonth(), first.getDate() + k * sub.every)));
  return out;
}

const today = (now: Date) => isoDay(now);

export function isPaused(sub: Subscription, now: Date): boolean {
  return sub.pauseUntil !== null && sub.pauseUntil > today(now);
}

export function stateOf(sub: Subscription, day: string, now: Date): State {
  if (sub.received.includes(day)) return 'received';
  if (sub.skips.includes(day)) return 'skipped';
  if (sub.pauseUntil !== null && day < sub.pauseUntil) return 'paused';
  return day < today(now) ? 'past' : 'due';
}

export function upcoming(sub: Subscription, now: Date, count = LIST_COUNT): string[] {
  return deliveryDays(sub).filter((d) => d >= today(now)).slice(0, count);
}

export function recent(sub: Subscription, now: Date, count = PAST_COUNT): string[] {
  return deliveryDays(sub).filter((d) => d < today(now)).slice(-count);
}

/** A date that is a real day, at least `minDays` ahead and at most `maxDays` ahead. */
export function dateError(raw: string, now: Date, minDays: number, maxDays: number): 'date' | 'early' | 'late' | null {
  const n = daysUntil(raw, now);
  if (n === null) return 'date';
  if (n < minDays) return 'early';
  if (n > maxDays) return 'late';
  return null;
}

export function startSubscription(input: { every: Every; start: string; bouquet: Bouquet }, now: Date): Result<Subscription> {
  const total = stemCount(input.bouquet.stems);
  if (total < MIN_STEMS || total > MAX_STEMS) return { ok: false, why: 'empty' };
  const err = dateError(input.start, now, 1, START_AHEAD);
  if (err) return { ok: false, why: err };
  return {
    ok: true,
    value: { every: input.every, start: input.start, stems: { ...input.bouquet.stems }, wrap: input.bouquet.wrap, skips: [], pauseUntil: null, received: [] },
  };
}

/** Skip a future delivery, or take the skip back. Past and paused deliveries cannot be skipped. */
export function toggleSkip(sub: Subscription, day: string, now: Date): Subscription | null {
  if (!isDelivery(sub, day)) return null;
  if (sub.skips.includes(day)) return { ...sub, skips: sub.skips.filter((d) => d !== day) };
  if (day <= today(now)) return null;
  if (sub.pauseUntil !== null && day < sub.pauseUntil) return null;
  return { ...sub, skips: [...sub.skips, day].sort() };
}

/** Mark a delivery that has come as received, or undo it. Skipped and paused ones cannot be marked. */
export function toggleReceived(sub: Subscription, day: string, now: Date): Subscription | null {
  if (!isDelivery(sub, day) || day > today(now)) return null;
  if (sub.received.includes(day)) return { ...sub, received: sub.received.filter((d) => d !== day) };
  if (sub.skips.includes(day)) return null;
  if (sub.pauseUntil !== null && day < sub.pauseUntil) return null;
  return { ...sub, received: [...sub.received, day].sort() };
}

export function pause(sub: Subscription, until: string, now: Date): Result<Subscription> {
  const err = dateError(until, now, 1, PAUSE_MAX);
  if (err) return { ok: false, why: err };
  return { ok: true, value: { ...sub, pauseUntil: until } };
}

export const resume = (sub: Subscription): Subscription => ({ ...sub, pauseUntil: null });

export const frequencyOf = (sub: Subscription): 'weekly' | 'fortnightly' => (sub.every === 7 ? 'weekly' : 'fortnightly');

export function receivedIn(sub: Subscription, year: number): number {
  return sub.received.filter((d) => d.startsWith(`${year}-`)).length;
}

/** The stems of the saved bouquet, split by whether they are usually in bloom in that delivery's month. */
export function seasonFor(sub: Subscription, day: string, lang: Lang): { inSeason: string[]; outOfSeason: string[] } {
  const month = Number(day.slice(5, 7));
  const blooming = new Set(inBloom(month).map((b) => b.stem.id));
  const names = stems.filter((st) => (sub.stems[st.id] ?? 0) > 0);
  return {
    inSeason: names.filter((st) => blooming.has(st.id)).map((st) => st.name[lang]),
    outOfSeason: names.filter((st) => !blooming.has(st.id)).map((st) => st.name[lang]),
  };
}

/** Reads the saved subscription field by field. Anything broken means no subscription, never a crash. */
export function readSubscription(raw: string | null): Subscription | null {
  if (!raw) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!isRecord(v)) return null;
  if (v.every !== 7 && v.every !== 14) return null;
  if (!isIso(v.start)) return null;
  const bouquet = readDraft(JSON.stringify({ stems: v.stems, wrap: v.wrap }));
  if (stemCount(bouquet.stems) < MIN_STEMS) return null;
  const list = (x: unknown) => (Array.isArray(x) ? x.filter(isIso) : []);
  const sub: Subscription = {
    every: v.every,
    start: v.start,
    stems: bouquet.stems,
    wrap: bouquet.wrap,
    skips: [],
    pauseUntil: isIso(v.pauseUntil) ? v.pauseUntil : null,
    received: [],
  };
  sub.skips = list(v.skips).filter((d) => isDelivery(sub, d)).sort();
  sub.received = list(v.received).filter((d) => isDelivery(sub, d)).sort();
  return sub;
}
