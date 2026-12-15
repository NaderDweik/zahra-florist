// Year in bloom: the numbers for a recap card, made only from what this device has saved. Pure, no DOM.
import { arrangementById, stemCount, type Counts, type Line } from '../../site/logic';
import { readSent, type SentEntry } from '../digital-bouquet/logic';
import { readSubscription, receivedIn, type Subscription } from '../flower-subscription/logic';

export const STORE = {
  orders: 'zahra-florist:orders',
  order: 'zahra-florist:order',
  sent: 'zahra-florist:sent',
  subscription: 'zahra-florist:subscription',
} as const;
export const ORDERS_KEEP = 100;
export const SAMPLE = { stems: 84, orders: 6, links: 3, kept: 8 } as const;

export interface OrderRecord { placedAt: number; stems: number }
export interface Recap { year: number; stems: number; orders: number; links: number; kept: number; sample: boolean }

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const count = (n: unknown, max: number) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;

/** Flowers in one cart line: a custom bouquet counts its own stems, a shop arrangement its catalogue stems. */
export function stemsOfLine(line: Pick<Line, 'id' | 'qty' | 'stems'>): number {
  const per = line.stems ? stemCount(line.stems) : stemCount(arrangementById(line.id)?.stems ?? {});
  return per * line.qty;
}

export function orderRecord(order: { placedAt: number; lines: Pick<Line, 'id' | 'qty' | 'stems'>[] }): OrderRecord {
  return { placedAt: order.placedAt, stems: order.lines.reduce((n, l) => n + stemsOfLine(l), 0) };
}

/** Orders from the history, plus the last order if the history does not have it yet (orders made before the history). */
export function readOrders(rawList: string | null, rawLast: string | null): OrderRecord[] {
  let list: unknown = [];
  try { list = rawList ? JSON.parse(rawList) : []; } catch { list = []; }
  const out: OrderRecord[] = Array.isArray(list)
    ? list.filter((o): o is OrderRecord => isRecord(o) && typeof o.placedAt === 'number' && Number.isFinite(o.placedAt) && count(o.stems, 100000))
    : [];
  let last: unknown = null;
  try { last = rawLast ? JSON.parse(rawLast) : null; } catch { last = null; }
  if (isRecord(last) && typeof last.placedAt === 'number' && Number.isFinite(last.placedAt) && Array.isArray(last.lines)) {
    const lines = last.lines.filter((l): l is Pick<Line, 'id' | 'qty' | 'stems'> => isRecord(l) && typeof l.id === 'string' && count(l.qty, 50) && (l.qty as number) >= 1)
      .map((l) => ({ id: l.id, qty: l.qty as number, stems: isRecord(l.stems) ? (l.stems as Counts) : undefined }));
    const rec = orderRecord({ placedAt: last.placedAt, lines });
    if (!out.some((o) => o.placedAt === rec.placedAt)) out.push(rec);
  }
  return out.sort((a, b) => a.placedAt - b.placedAt).slice(-ORDERS_KEEP);
}

export function addOrder(list: OrderRecord[], rec: OrderRecord): OrderRecord[] {
  return [...list, rec].slice(-ORDERS_KEEP);
}

/** The recap for one year. With nothing saved for that year it is the example, flagged so the card says so. */
export function recapFor(year: number, data: { orders: OrderRecord[]; sent: SentEntry[]; sub: Subscription | null }): Recap {
  const orders = data.orders.filter((o) => new Date(o.placedAt).getFullYear() === year);
  const links = data.sent.filter((s) => s.day.startsWith(`${year}-`));
  const kept = data.sub ? receivedIn(data.sub, year) : 0;
  const subStems = data.sub ? stemCount(data.sub.stems) * kept : 0;
  const stems = orders.reduce((n, o) => n + o.stems, 0) + links.reduce((n, s) => n + s.stems, 0) + subStems;
  if (stems === 0 && orders.length === 0 && links.length === 0 && kept === 0) {
    return { year, ...SAMPLE, sample: true };
  }
  return { year, stems, orders: orders.length, links: links.length, kept, sample: false };
}

/** Everything the recap reads, from the raw stored values. */
export function readRecapData(raw: Record<string, string | null>) {
  return {
    orders: readOrders(raw[STORE.orders] ?? null, raw[STORE.order] ?? null),
    sent: readSent(raw[STORE.sent] ?? null),
    sub: readSubscription(raw[STORE.subscription] ?? null),
  };
}
