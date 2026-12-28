// Digital bouquet: a bouquet packed into a link (#/open?d=...) and read back with checks. Pure, no DOM.
import { stems, wraps, type Lang } from '../../site/content';
import { CARD_LIMIT, MAX_PER_TYPE, MAX_STEMS, MIN_STEMS, type Counts } from '../../site/logic';

export const VERSION = 1;
export const LINK_LIMIT = 2048;
export const PETALS = 12;
export const SENT_KEEP = 200;
export const STORE = { draft: 'zahra-florist:draft', sent: 'zahra-florist:sent' } as const;

export interface Bouquet { stems: Counts; wrap: string; note: string }
export type Reason = 'long' | 'broken' | 'empty' | 'stems' | 'wrap' | 'note' | 'contact';
export type Opened = { ok: true; bouquet: Bouquet } | { ok: false; why: Reason };
export interface SentEntry { day: string; stems: number }

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const fail = (why: Reason): Opened => ({ ok: false, why });

// Digits in Latin or Arabic-Indic form, and runs of them with the separators people type between them.
const DIGIT = '[0-9\\u0660-\\u0669]';
const NUMBER_RUN = new RegExp(`${DIGIT}[0-9\\u0660-\\u0669\\s().+-]*${DIGIT}`, 'g');
const NOT_DIGIT = /[^0-9٠-٩]/g;

/** A phone number, or anything that looks like one, must never travel inside a link. */
export const hasContactNumber = (note: string) =>
  (note.match(NUMBER_RUN) ?? []).some((run) => run.replace(NOT_DIGIT, '').length >= 7);

/** Null when the note may go into a link; otherwise the reason it may not. Length counts characters, not UTF-16 units. */
export function checkNote(note: string): Reason | null {
  if ([...note].length > CARD_LIMIT) return 'note';
  if (hasContactNumber(note)) return 'contact';
  return null;
}

const toBase64Url = (text: string) => {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (raw: string) => {
  const b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function encodeBouquet(b: Bouquet): string {
  const s: Counts = {};
  for (const st of stems) {
    const n = b.stems[st.id] ?? 0;
    if (n > 0) s[st.id] = n;
  }
  return toBase64Url(JSON.stringify({ v: VERSION, s, w: b.wrap, n: b.note }));
}

/** Reads a link's data field by field. Anything unknown, out of range or too long is refused. */
export function decodeBouquet(raw: string): Opened {
  if (raw.length > LINK_LIMIT) return fail('long');
  if (!/^[A-Za-z0-9_-]+$/.test(raw)) return fail('broken');
  let v: unknown;
  try { v = JSON.parse(fromBase64Url(raw)); } catch { return fail('broken'); }
  if (!isRecord(v) || v.v !== VERSION || !isRecord(v.s)) return fail('broken');

  const counts: Counts = {};
  let total = 0;
  for (const [id, n] of Object.entries(v.s)) {
    if (!stems.some((st) => st.id === id)) return fail('stems');
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > MAX_PER_TYPE) return fail('stems');
    counts[id] = n;
    total += n;
  }
  if (total === 0) return fail('empty');
  if (total < MIN_STEMS || total > MAX_STEMS) return fail('stems');

  const wrap = v.w;
  if (typeof wrap !== 'string' || !wraps.some((w) => w.id === wrap)) return fail('wrap');
  const note = v.n;
  if (typeof note !== 'string') return fail('broken');
  const bad = checkNote(note);
  if (bad) return fail(bad);
  return { ok: true, bouquet: { stems: counts, wrap, note } };
}

/** The saved builder draft, sanitised. Junk in storage falls back to an empty bouquet. */
export function readDraft(raw: string | null): Bouquet {
  const empty: Bouquet = { stems: {}, wrap: wraps[0].id, note: '' };
  if (!raw) return empty;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return empty; }
  if (!isRecord(v) || !isRecord(v.stems)) return empty;
  const counts: Counts = {};
  let total = 0;
  for (const st of stems) {
    const n = v.stems[st.id];
    if (typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= MAX_PER_TYPE) {
      counts[st.id] = n;
      total += n;
    }
  }
  if (total > MAX_STEMS) return empty;
  const wrap = typeof v.wrap === 'string' && wraps.some((w) => w.id === v.wrap) ? v.wrap : wraps[0].id;
  return { stems: counts, wrap, note: '' };
}

/** One petal per stem, flowers first, the types taken in turn so every colour shows. Capped at PETALS. */
export function petalPlan(counts: Counts): string[] {
  const pools = stems.map((st) => ({ id: st.id, n: counts[st.id] ?? 0, filler: st.filler === true }));
  const take = (list: { id: string; n: number }[]) => {
    const out: string[] = [];
    let more = true;
    while (more) {
      more = false;
      for (const p of list) if (p.n > 0) { out.push(p.id); p.n -= 1; more = true; }
    }
    return out;
  };
  const flowers = take(pools.filter((p) => !p.filler));
  const fillers = take(pools.filter((p) => p.filler));
  return [...flowers, ...fillers].slice(0, PETALS);
}

/** Lines of a bouquet in catalogue order, for a readable summary. */
export function lines(counts: Counts, lang: Lang) {
  return stems
    .filter((st) => (counts[st.id] ?? 0) > 0)
    .map((st) => ({ id: st.id, name: st.name[lang], color: st.color, n: counts[st.id] as number }));
}

/** Keeps the record of links made on this device, newest last, for the year recap. */
export function addSent(list: SentEntry[], entry: SentEntry): SentEntry[] {
  return [...list, entry].slice(-SENT_KEEP);
}

export function readSent(raw: string | null): SentEntry[] {
  if (!raw) return [];
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(v)) return [];
  return v
    .filter((e): e is SentEntry => isRecord(e) && typeof e.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.day)
      && typeof e.stems === 'number' && Number.isInteger(e.stems) && e.stems >= 1 && e.stems <= MAX_STEMS)
    .slice(-SENT_KEEP);
}
