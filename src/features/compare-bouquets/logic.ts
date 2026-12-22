// Compare bouquets: size, vase life, price and scent side by side. Pure functions, no DOM.
import type { Arrangement } from '../../site/content';
import { vaseLife, type Range } from '../vase-life/logic';

export type Scent = 'none' | 'light' | 'strong';
// Typical scent of each stem. Real scent varies by variety, so these are general guides.
export const SCENT: Record<string, Scent> = {
  rose: 'light',
  peony: 'light',
  ranunculus: 'none',
  tulip: 'none',
  lily: 'strong',
  eucalyptus: 'light',
  gypsophila: 'light',
};
const RANK: Record<Scent, number> = { none: 0, light: 1, strong: 2 };

export const MIN_COMPARE = 2;
export const MAX_COMPARE = 3;

/** The strongest scent of any stem in the bouquet. Unknown stems and empty bouquets count as no scent. */
export function scentOf(counts: Record<string, number>): Scent {
  let best: Scent = 'none';
  for (const [id, n] of Object.entries(counts)) {
    if (!(n > 0) || !Object.hasOwn(SCENT, id)) continue;
    if (RANK[SCENT[id]] > RANK[best]) best = SCENT[id];
  }
  return best;
}

export interface Entry { id: string; stems: number; price: number; life: Range | null; scent: Scent }

export function summarise(a: Arrangement): Entry {
  return {
    id: a.id,
    stems: Object.values(a.stems).reduce((n, v) => n + (v || 0), 0),
    price: a.price,
    life: vaseLife([a.stems]),
    scent: scentOf(a.stems),
  };
}

/**
 * The cheapest and the longest-lasting of the compared bouquets. Ties are all marked. When every bouquet
 * is the same, nothing is marked, because there is no best to point to. Fewer than MIN_COMPARE gives none.
 */
export function bestIn(entries: Entry[]): { cheapest: string[]; longest: string[] } {
  const none = { cheapest: [] as string[], longest: [] as string[] };
  if (entries.length < MIN_COMPARE) return none;
  const prices = new Set(entries.map((e) => e.price));
  const cheapest = prices.size > 1 ? entries.filter((e) => e.price === Math.min(...prices)).map((e) => e.id) : [];
  const withLife = entries.filter((e): e is Entry & { life: Range } => e.life !== null);
  const highs = new Set(withLife.map((e) => e.life.high));
  const top = Math.max(...withLife.map((e) => e.life.high));
  const longest = highs.size > 1 ? withLife.filter((e) => e.life.high === top).map((e) => e.id) : [];
  return { cheapest, longest };
}
