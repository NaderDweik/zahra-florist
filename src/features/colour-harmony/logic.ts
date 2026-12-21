// Colour harmony helper: a palette in, the stems that match it out. Pure functions, no DOM.
import { stems, type Stem } from '../../site/content';
import type { Counts } from '../../site/logic';

export type Rule = 'similar' | 'contrast' | 'triad';
export interface RuleSpec { offsets: number[]; tolerance: number }

// Hue offsets from each palette colour, and how far (in degrees) a stem may drift and still match.
export const RULES: Record<Rule, RuleSpec> = {
  similar: { offsets: [0], tolerance: 40 },
  contrast: { offsets: [180], tolerance: 30 },
  triad: { offsets: [120, 240], tolerance: 25 },
};

export const MAX_COLOURS = 3;
export interface Rgb { r: number; g: number; b: number }
export interface Hsl { h: number; s: number; l: number }

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** A #rgb or #rrggbb colour, with or without the #. Null for anything else. */
export function parseHex(input: string): Rgb | null {
  const m = HEX.exec(input.trim());
  if (!m) return null;
  const digits = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const n = Number.parseInt(digits, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export type Palette = { ok: true; colours: Rgb[] } | { ok: false; reason: 'empty' | 'invalid' | 'many' };

/** Reads a palette typed as hex codes separated by commas or spaces. Up to MAX_COLOURS, at least one. */
export function parsePalette(text: string): Palette {
  const parts = text.split(/[\s,;]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return { ok: false, reason: 'empty' };
  if (parts.length > MAX_COLOURS) return { ok: false, reason: 'many' };
  const colours: Rgb[] = [];
  for (const p of parts) {
    const c = parseHex(p);
    if (!c) return { ok: false, reason: 'invalid' };
    colours.push(c);
  }
  return { ok: true, colours };
}

export function toHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

/** Near-white, cream, grey or black stems go with any colour. */
export const isNeutral = ({ s, l }: Hsl) => s < 0.12 || l > 0.9 || l < 0.08;

/** The smallest angle between two hues, from 0 to 180 degrees. */
export function hueGap(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}

export interface Match { stem: Stem; neutral: boolean; gap: number }

/**
 * Stems that match a palette under a rule. Coloured stems match when their hue is within the rule's tolerance
 * of a palette hue or its offsets. Neutral stems always match. Coloured matches come first, closest first.
 */
export function harmonise(colours: Rgb[], rule: Rule, catalogue: Stem[] = stems): Match[] {
  const spec = RULES[rule];
  const targets = colours.map((c) => toHsl(c).h).flatMap((h) => spec.offsets.map((o) => (h + o) % 360));
  const found: Match[] = [];
  for (const stem of catalogue) {
    const hsl = toHsl(parseHex(stem.color) ?? { r: 0, g: 0, b: 0 });
    if (isNeutral(hsl)) {
      found.push({ stem, neutral: true, gap: Number.POSITIVE_INFINITY });
      continue;
    }
    const gap = Math.min(...targets.map((t) => hueGap(hsl.h, t)));
    if (gap <= spec.tolerance) found.push({ stem, neutral: false, gap });
  }
  return found.sort((a, b) => {
    if (a.neutral !== b.neutral) return a.neutral ? 1 : -1;
    return a.neutral ? 0 : a.gap - b.gap;
  });
}

/** Stem counts to offer for a set of matches: four of each flower, three of each filler. */
export function suggestCounts(matches: Match[]): Counts {
  return Object.fromEntries(matches.map((m) => [m.stem.id, m.stem.filler ? 3 : 4]));
}
