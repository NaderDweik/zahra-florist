// Language of flowers: which stems pair well and which need a warning. Pure functions, no DOM.
import { stems, type Stem } from '../../site/content';

// Stem id -> ids of stems that pair well with it (traditional florist pairings).
export const PAIRINGS: Record<string, string[]> = {
  rose: ['eucalyptus', 'gypsophila', 'ranunculus'],
  peony: ['rose', 'gypsophila'],
  ranunculus: ['peony', 'eucalyptus'],
  tulip: ['eucalyptus', 'ranunculus'],
  lily: ['tulip', 'eucalyptus'],
  eucalyptus: ['rose', 'ranunculus', 'tulip'],
  gypsophila: ['rose', 'peony'],
};

const CAT_WARNING_IDS = new Set(['lily']);

/** Stems that pair with `id`, in catalogue order. Unknown ids, the flower itself and repeats never appear. */
export function pairingsFor(id: string, catalogue: Stem[] = stems): Stem[] {
  const wanted = new Set(Object.hasOwn(PAIRINGS, id) ? PAIRINGS[id] : []);
  return catalogue.filter((s) => s.id !== id && wanted.has(s.id));
}

/** True for flowers that are toxic to cats and need a visible warning. */
export const needsCatWarning = (id: string) => CAT_WARNING_IDS.has(id);
