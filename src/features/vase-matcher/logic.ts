// Vase matcher: measure a vase, get the stem count it takes and the stem length that suits it. Pure functions, no DOM.
import { stems } from '../../site/content';
import { MAX_PER_TYPE, MAX_STEMS, MIN_STEMS, type Counts } from '../../site/logic';

export const HEIGHT_RANGE = { min: 3, max: 100 } as const;
export const OPENING_RANGE = { min: 1, max: 60 } as const;
// Rough room each stem needs at the rim: its own width plus a little air, so the head does not crowd.
export const RIM_CM_PER_STEM = 3;
export const FILLER_ID = 'eucalyptus';
// Share of a bouquet that is the chosen flower. The rest is filler, when there is room for it.
const MAIN_SHARE = 0.75;

/** A length in centimetres from a text field. Accepts a comma as the decimal mark. Null when empty, not a number, or out of range. */
export function parseCm(text: string, range: { min: number; max: number }): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '') return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < range.min || n > range.max) return null;
  return n;
}

/** How many stems fit across the opening. Rim circumference divided by the room each stem needs. */
export function stemCapacity(openingCm: number): number {
  return Math.max(0, Math.floor((Math.PI * openingCm) / RIM_CM_PER_STEM));
}

/** Stem length range: 1.5 to 2 times the vase height when the vase is tall, or the opening width when it is wide. Rounded to 5 cm. */
export function stemLength(heightCm: number, openingCm: number): { low: number; high: number } {
  const basis = Math.max(heightCm, openingCm);
  const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5);
  return { low: round5(basis * 1.5), high: round5(basis * 2) };
}

export type Verdict =
  | { kind: 'ok'; stems: number; low: number; high: number }
  | { kind: 'tooNarrow'; stems: number; low: number; high: number }
  | { kind: 'tooLarge'; stems: number; low: number; high: number };

/** The advice for one vase. A bouquet needs at least MIN_STEMS and the builder holds at most MAX_STEMS. */
export function advise(heightCm: number, openingCm: number): Verdict {
  const { low, high } = stemLength(heightCm, openingCm);
  const capacity = stemCapacity(openingCm);
  if (capacity < MIN_STEMS) return { kind: 'tooNarrow', stems: capacity, low, high };
  if (capacity > MAX_STEMS) return { kind: 'tooLarge', stems: MAX_STEMS, low, high };
  return { kind: 'ok', stems: capacity, low, high };
}

/**
 * A bouquet of `count` stems: about three quarters of the chosen flower and the rest filler, within the builder limits.
 * The flower is capped at MAX_PER_TYPE and the total at MAX_STEMS. Unknown or filler flowers fall back to a rose.
 */
export function mixFor(count: number, mainId: string): Counts {
  const total = Math.min(MAX_STEMS, Math.max(0, Math.floor(count)));
  const mainStem = stems.find((s) => s.id === mainId && !s.filler) ?? stems.find((s) => s.id === 'rose')!;
  const main = Math.min(MAX_PER_TYPE, Math.ceil(total * MAIN_SHARE));
  const rest = Math.min(MAX_PER_TYPE, total - main);
  const filler = stems.find((s) => s.id === FILLER_ID && s.filler);
  const counts: Counts = {};
  if (main > 0) counts[mainStem.id] = main;
  if (filler && rest > 0) counts[filler.id] = rest;
  return counts;
}
