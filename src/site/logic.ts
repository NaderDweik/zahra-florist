// Pure helpers for Zahra Flowers: pricing, the bouquet drawing, delivery cutoff and validation.
// No DOM access here, so the same functions run at build time (static cards) and in the browser.
import { areas, arrangements, slots, stems, wraps, type Area, type Slot, type Stem, type StemKind, type Wrap } from './content';

export interface Line { id: string; qty: number; stems?: Record<string, number>; wrap?: string }
export type Counts = Record<string, number>;

export const MIN_STEMS = 3;
export const MAX_STEMS = 40;
export const MAX_PER_TYPE = 20;
export const CUTOFF_HOUR = 14;
export const SAME_DAY_LEAD_MIN = 120;
export const CARD_LIMIT = 160;

const pad = (n: number) => String(n).padStart(2, '0');
export const stemById = (id: string): Stem | undefined => stems.find((s) => s.id === id);
export const wrapById = (id: string): Wrap => wraps.find((w) => w.id === id) ?? wraps[0];
export const areaById = (id: string): Area | undefined => areas.find((a) => a.id === id);
export const arrangementById = (id: string) => arrangements.find((a) => a.id === id);

export const stemCount = (counts: Counts) => Object.values(counts).reduce((n, v) => n + (v || 0), 0);

/** Adds counts to a draft bouquet. Stops at the per-flower and total limits and ignores unknown stems. */
export function addCounts(draft: Counts, add: Counts): { counts: Counts; added: number } {
  const counts: Counts = { ...draft };
  let total = stemCount(counts);
  let added = 0;
  for (const s of stems) {
    const want = Math.max(0, Math.floor(Number(add[s.id]) || 0));
    const have = counts[s.id] ?? 0;
    const take = Math.min(want, MAX_PER_TYPE - have, MAX_STEMS - total);
    if (take > 0) {
      counts[s.id] = have + take;
      total += take;
      added += take;
    }
  }
  return { counts, added };
}

export function bouquetPrice(counts: Counts, wrapId: string): number {
  const flowers = stems.reduce((sum, s) => sum + (counts[s.id] ?? 0) * s.price, 0);
  return Math.round((flowers + wrapById(wrapId).price) * 100) / 100;
}

/** Unit price of a cart line: custom bouquets are priced from their stems, ready arrangements are fixed. */
export function lineUnit(line: Line): number {
  if (line.stems) return bouquetPrice(line.stems, line.wrap ?? 'kraft');
  return arrangementById(line.id)?.price ?? 0;
}

export const cartSubtotal = (lines: Line[]) =>
  Math.round(lines.reduce((sum, l) => sum + lineUnit(l) * l.qty, 0) * 100) / 100;

/* ---------- bouquet drawing (layered SVG, back to front) ---------- */
const GOLDEN = 2.39996;

function headSvg(s: Stem, x: number, y: number, r: number, rot: number): string {
  const edge = 'rgba(42,26,38,.16)';
  const k: StemKind = s.kind;
  if (k === 'round') {
    const petals = [0, 1, 2, 3, 4, 5]
      .map((a) => `<ellipse cx="${x}" cy="${y - r * 0.5}" rx="${r * 0.5}" ry="${r * 0.56}" transform="rotate(${a * 60 + rot} ${x} ${y})" fill="${s.color}" stroke="${edge}" stroke-width=".8"/>`)
      .join('');
    return `${petals}<circle cx="${x}" cy="${y}" r="${r * 0.2}" fill="#f6d98a" opacity=".85"/>`;
  }
  if (k === 'cup') {
    return `<path d="M${x - r * 0.72} ${y - r * 0.2} Q${x - r * 0.62} ${y + r * 0.95} ${x} ${y + r * 0.95} Q${x + r * 0.62} ${y + r * 0.95} ${x + r * 0.72} ${y - r * 0.2} Q${x} ${y - r * 0.95} ${x - r * 0.72} ${y - r * 0.2}Z" fill="${s.color}" stroke="${edge}" stroke-width=".8"/>`
      + `<path d="M${x} ${y - r * 0.7} Q${x - r * 0.2} ${y} ${x} ${y + r * 0.7} Q${x + r * 0.2} ${y} ${x} ${y - r * 0.7}Z" fill="#ffffff" opacity=".22"/>`;
  }
  if (k === 'star') {
    const petals = [0, 1, 2, 3, 4, 5]
      .map((a) => `<ellipse cx="${x}" cy="${y - r * 0.5}" rx="${r * 0.2}" ry="${r * 0.95}" transform="rotate(${a * 60 + rot} ${x} ${y})" fill="${s.color}" stroke="${edge}" stroke-width=".8"/>`)
      .join('');
    return `${petals}<circle cx="${x}" cy="${y}" r="${r * 0.14}" fill="#c9a24a" opacity=".8"/>`;
  }
  if (k === 'tiny') {
    return [0, 1, 2, 3, 4, 5, 6]
      .map((a) => {
        const ang = ((a * 360) / 7 + rot) * (Math.PI / 180);
        return `<circle cx="${(x + Math.cos(ang) * r * 0.5).toFixed(1)}" cy="${(y + Math.sin(ang) * r * 0.5).toFixed(1)}" r="${(r * 0.34).toFixed(1)}" fill="${s.color}" stroke="${edge}" stroke-width=".6"/>`;
      })
      .join('');
  }
  // leaf
  return [-42, 0, 42]
    .map((a) => `<ellipse cx="${x}" cy="${y - r * 0.5}" rx="${r * 0.3}" ry="${r * 0.9}" transform="rotate(${a + rot} ${x} ${y})" fill="${s.color}" stroke="${edge}" stroke-width=".6"/>`)
    .join('');
}

function wrapSvg(w: Wrap): string {
  if (w.id === 'box') {
    return `<path d="M70 196 L250 196 L238 292 L82 292 Z" fill="${w.color}"/>`
      + `<path d="M70 196 L250 196 L246 208 L74 208 Z" fill="#9a6640"/>`
      + `<path d="M150 200 L170 200 L170 292 L150 292 Z" fill="#c9a27a" opacity=".5"/>`;
  }
  if (w.id === 'silk') {
    return `<path d="M76 200 L244 200 L196 294 L124 294 Z" fill="${w.color}"/>`
      + `<path d="M160 204 L160 292" stroke="#e7a9a1" stroke-width="3"/>`
      + `<ellipse cx="146" cy="196" rx="13" ry="8" fill="#e7a9a1" transform="rotate(-18 146 196)"/>`
      + `<ellipse cx="174" cy="196" rx="13" ry="8" fill="#e7a9a1" transform="rotate(18 174 196)"/>`;
  }
  // kraft
  return `<path d="M72 198 L248 198 L194 294 L126 294 Z" fill="${w.color}"/>`
    + `<path d="M104 228 L216 228" stroke="#a7825a" stroke-width="1.2" opacity=".55"/>`
    + `<path d="M96 252 L224 252" stroke="#a7825a" stroke-width="1.2" opacity=".55"/>`;
}

/** Renders a bouquet as a 320x320 SVG string. Empty counts render just the wrap. */
export function bouquetSvg(counts: Counts, wrapId: string): string {
  const CX = 160;
  const CY = 150;
  const flowers: Stem[] = [];
  const fillers: Stem[] = [];
  for (const s of stems) {
    const n = Math.min(counts[s.id] ?? 0, 12);
    for (let i = 0; i < n; i++) (s.filler ? fillers : flowers).push(s);
  }
  const fl = flowers.slice(0, 30);
  const fi = fillers.slice(0, 24);

  const back = fi.map((s, k) => {
    const th = k * GOLDEN + 1.1;
    const x = CX + Math.cos(th) * (100 + (k % 3) * 8);
    const y = CY - 26 + Math.sin(th) * 86;
    return headSvg(s, x, y, s.kind === 'tiny' ? 11 : 18, k * 17);
  });

  const front = fl.map((s, k) => {
    const th = k * GOLDEN + 0.3;
    const rad = 16 + 80 * Math.sqrt((k + 0.5) / Math.max(fl.length, 1));
    const x = CX + Math.cos(th) * rad * 1.08;
    const y = CY - 24 + Math.sin(th) * rad * 0.82;
    const r = s.id === 'peony' ? 27 : s.kind === 'cup' ? 19 : 22;
    return { y, svg: headSvg(s, x, y, r, k * 23), stemTo: [x, y] as const };
  });
  front.sort((a, b) => a.y - b.y);

  const stemLines = front
    .map((f) => f.stemTo)
    .map(([x, y]) => `<path d="M${CX} 262 Q${CX + (x - CX) * 0.3} ${(262 + y) / 2 + 30} ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#3f6b43" stroke-width="2" stroke-linecap="round" opacity=".9"/>`)
    .join('');

  const w = wrapById(wrapId);
  const empty = fl.length + fi.length === 0;
  return `<svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">`
    + `<ellipse cx="160" cy="300" rx="92" ry="9" fill="#2a1a26" opacity=".08"/>`
    + (empty ? '' : `<g class="zf-bq__back">${back.join('')}</g>${stemLines}<g class="zf-bq__front">${front.map((f) => f.svg).join('')}</g>`)
    + wrapSvg(w)
    + `</svg>`;
}

/* ---------- delivery ---------- */
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function dayKind(now: Date, iso: string): 'past' | 'today' | 'future' {
  const today = isoDay(now);
  return iso < today ? 'past' : iso === today ? 'today' : 'future';
}

export const sameDayOpen = (now: Date) => now.getHours() < CUTOFF_HOUR;

/** Windows a customer may pick for a date. Same-day windows must start two hours after now. */
export function availableSlots(now: Date, iso: string): Slot[] {
  const kind = dayKind(now, iso);
  if (kind === 'past') return [];
  if (kind === 'future') return slots;
  if (!sameDayOpen(now)) return [];
  const earliest = now.getHours() * 60 + now.getMinutes() + SAME_DAY_LEAD_MIN;
  return slots.filter((s) => s.from * 60 >= earliest);
}

export const slotLabel = (s: Slot) => `${pad(s.from)}:00 – ${pad(s.to)}:00`;

/* ---------- checkout ---------- */
export interface Draft {
  name: string;
  phone: string;
  address: string;
  area: string;
  date: string;
  slot: string;
  gift: boolean;
  to: string;
  from: string;
  message: string;
  pay: 'cod' | 'cliq';
}
export type FieldError = 'nameErr' | 'phoneErr' | 'addressErr' | 'areaErr' | 'dateErr' | 'datePast' | 'dateCutoff' | 'dateNoSameDay' | 'timeErr' | 'timeNone' | 'messageErr';
export type Errors = Partial<Record<'name' | 'phone' | 'address' | 'area' | 'date' | 'slot' | 'message', FieldError>>;

export const phoneOk = (raw: string) => /^(\+962|00962|0)?7[789]\d{7}$/.test(raw.replace(/[\s-]/g, ''));

export function validateCheckout(d: Draft, now: Date): Errors {
  const e: Errors = {};
  if (!d.name.trim()) e.name = 'nameErr';
  if (!phoneOk(d.phone)) e.phone = 'phoneErr';
  if (d.address.trim().length < 6) e.address = 'addressErr';
  const area = areaById(d.area);
  if (!area) e.area = 'areaErr';
  if (!d.date) {
    e.date = 'dateErr';
  } else {
    const kind = dayKind(now, d.date);
    if (kind === 'past') e.date = 'datePast';
    else if (kind === 'today' && !sameDayOpen(now)) e.date = 'dateCutoff';
    else if (kind === 'today' && area && !area.sameDay) e.date = 'dateNoSameDay';
  }
  if (!e.date) {
    const open = availableSlots(now, d.date);
    if (open.length === 0) e.slot = 'timeNone';
    else if (!open.some((s) => s.id === d.slot)) e.slot = 'timeErr';
  }
  if (d.gift && !d.message.trim()) e.message = 'messageErr';
  return e;
}

export const deliveryFee = (areaId: string) => areaById(areaId)?.fee ?? 0;

/** A short, readable order number derived from the timestamp. */
export const orderNumber = (ts: number) => `ZF-${Math.floor(ts / 1000 % 1e6).toString(36).toUpperCase().padStart(4, '0')}`;
