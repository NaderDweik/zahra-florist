// Season calendar: which stems are in bloom each month, and which are at their best value. Pure functions, no DOM.
import { stems, type Stem } from '../../site/content';

export interface Season { months: number[]; peak: number[] }

// Typical months for each stem in the local market (1 = January). Peak months are when the stem is most plentiful,
// which is usually when it is better value. These are general guides; the shop can confirm what is in stock.
export const SEASONS: Record<string, Season> = {
  rose: { months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], peak: [3, 4, 5] },
  peony: { months: [3, 4, 5, 6], peak: [4, 5] },
  ranunculus: { months: [1, 2, 3, 4, 5], peak: [2, 3] },
  tulip: { months: [2, 3, 4], peak: [3] },
  lily: { months: [5, 6, 7, 8], peak: [6, 7] },
  eucalyptus: { months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], peak: [1, 2] },
  gypsophila: { months: [5, 6, 7, 8, 9], peak: [6, 7] },
};

export interface Bloom { stem: Stem; best: boolean }

const isMonth = (m: number) => Number.isInteger(m) && m >= 1 && m <= 12;

/** Stems in bloom in a month, in catalogue order. `best` marks the peak months. Bad months give an empty list. */
export function inBloom(month: number, catalogue: Stem[] = stems): Bloom[] {
  if (!isMonth(month)) return [];
  return catalogue.flatMap((stem) => {
    const season = Object.hasOwn(SEASONS, stem.id) ? SEASONS[stem.id] : undefined;
    if (!season || !season.months.includes(month)) return [];
    return [{ stem, best: season.peak.includes(month) }];
  });
}

export const bestValueIn = (month: number, catalogue: Stem[] = stems): Stem[] =>
  inBloom(month, catalogue).filter((b) => b.best).map((b) => b.stem);
