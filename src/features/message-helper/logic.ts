// Card message drafts: pick an occasion and tone, get an editable starting message. Pure functions, no DOM.
import { CARD_LIMIT } from '../../site/logic';
import { occasionIds, type Occasion } from '../../site/content';

export const TONES = ['warm', 'playful', 'formal'] as const;
export type Tone = (typeof TONES)[number];
export const NAME_LIMIT = 28; // same as the To and From fields at checkout

export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, NAME_LIMIT).trim();
}

/** One draft for an occasion and tone. `variant` cycles through the options. Returns '' when there is no name or the choice is unknown. */
export function draftFor(
  pool: Record<string, Record<string, string[]>>,
  occasion: string,
  tone: string,
  variant: number,
  rawName: string,
): string {
  const name = cleanName(rawName);
  if (!name) return '';
  if (!occasionIds.includes(occasion as Occasion)) return '';
  const options = pool[occasion]?.[tone];
  if (!options || options.length === 0) return '';
  const i = ((variant % options.length) + options.length) % options.length;
  return options[i].replaceAll('{name}', name).slice(0, CARD_LIMIT);
}

export const optionCount = (pool: Record<string, Record<string, string[]>>, occasion: string, tone: string) =>
  pool[occasion]?.[tone]?.length ?? 0;
