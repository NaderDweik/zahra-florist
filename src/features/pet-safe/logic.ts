// Pet-safe filter and warning list: which flowers are a risk to cats and dogs. Pure functions, no DOM.
// This is general guidance from common pet-safety lists, not veterinary advice. When in doubt, ask a vet.
import type { Bi } from '../../site/content';

export type Pet = 'cat' | 'dog';
export type Level = 'low' | 'check' | 'avoid';
export const PETS: Pet[] = ['cat', 'dog'];
const RANK: Record<Level, number> = { low: 0, check: 1, avoid: 2 };

// Stem id -> how risky it is for each pet. Anything not listed here counts as 'check'.
// Roses are the only stem marked low: the ASPCA lists them as non-toxic to cats and dogs. Peonies, ranunculus (buttercup),
// tulips and baby's breath are on the ASPCA toxic lists for both, and eucalyptus too. Lilies are the worst for cats; for
// dogs the lists differ by lily type, so that stays 'check'. Anything not listed is 'check', never safe.
export const PET_LEVELS: Record<string, Record<Pet, Level>> = {
  rose: { cat: 'low', dog: 'low' },
  peony: { cat: 'avoid', dog: 'avoid' },
  ranunculus: { cat: 'avoid', dog: 'avoid' },
  tulip: { cat: 'avoid', dog: 'avoid' },
  lily: { cat: 'avoid', dog: 'check' },
  eucalyptus: { cat: 'avoid', dog: 'avoid' },
  gypsophila: { cat: 'avoid', dog: 'avoid' },
};

export const levelFor = (id: string, pet: Pet): Level =>
  Object.hasOwn(PET_LEVELS, id) ? PET_LEVELS[id][pet] : 'check';

/** The most serious level in a bouquet, for either pet. Empty bouquets are low. */
export function worstLevel(counts: Record<string, number>): Level {
  let worst: Level = 'low';
  for (const [id, n] of Object.entries(counts)) {
    if (!(n > 0)) continue;
    for (const pet of PETS) {
      const level = levelFor(id, pet);
      if (RANK[level] > RANK[worst]) worst = level;
    }
  }
  return worst;
}

/** A bouquet is hidden by the filter when any stem is toxic to a cat or a dog. Ones to check stay visible, with a note. */
export const isPetSafe = (counts: Record<string, number>) => worstLevel(counts) !== 'avoid';

export interface WarningEntry { id: string; name: Bi; cat: Level; dog: Level; note: Bi }

// The warning list. Includes flowers that are not in the shop but turn up in other bouquets and gardens.
export const WARNINGS: WarningEntry[] = [
  {
    id: 'lily',
    name: { en: 'Lilies (Lilium)', ar: 'الزنبق الحقيقي (ليليوم)' },
    cat: 'avoid',
    dog: 'check',
    note: { en: 'Very toxic to cats, even the pollen and the water in the vase. Keep them out of the room. For dogs, check with your vet.', ar: 'سام جداً للقطط، حتى غبار الطلع وماء المزهرية. أبعديه عن الغرفة. أما الكلاب فاسألي الطبيب البيطري.' },
  },
  {
    id: 'daylily',
    name: { en: 'Daylilies (Hemerocallis)', ar: 'زنبق النهار (هيميروكاليس)' },
    cat: 'avoid',
    dog: 'check',
    note: { en: 'Very toxic to cats, even in small amounts. For dogs, check with your vet. Not sold here, but common in gardens and other shops.', ar: 'سام جداً للقطط حتى بكميات صغيرة. أما الكلاب فاسألي الطبيب البيطري. لا نبيعه هنا، لكنه شائع في الحدائق والمحال الأخرى.' },
  },
  {
    id: 'eucalyptus',
    name: { en: 'Eucalyptus', ar: 'كافور' },
    cat: 'avoid',
    dog: 'avoid',
    note: { en: 'Its oils can cause vomiting, drooling and weakness in both cats and dogs.', ar: 'زيوته قد تسبب القيء والسيلان والضعف للقطط والكلاب.' },
  },
  {
    id: 'tulip',
    name: { en: 'Tulips', ar: 'التوليب' },
    cat: 'avoid',
    dog: 'avoid',
    note: { en: 'Toxic to cats and dogs, and the bulbs are the most harmful part. Can cause vomiting, drooling and an upset stomach.', ar: 'سام للقطط والكلاب، والأبصال أخطر أجزائه. قد يسبب القيء وسيلان اللعاب واضطراب المعدة.' },
  },
  {
    id: 'ranunculus',
    name: { en: 'Ranunculus', ar: 'رانونكيولس' },
    cat: 'avoid',
    dog: 'avoid',
    note: { en: 'Toxic to cats and dogs. It can irritate the mouth and stomach and cause drooling and vomiting.', ar: 'سام للقطط والكلاب. قد يهيّج الفم والمعدة ويسبب سيلان اللعاب والقيء.' },
  },
  {
    id: 'peony',
    name: { en: 'Peonies', ar: 'الفاوانيا' },
    cat: 'avoid',
    dog: 'avoid',
    note: { en: 'Toxic to cats and dogs. It can cause vomiting, diarrhoea and tiredness.', ar: 'سام للقطط والكلاب. قد يسبب القيء والإسهال والخمول.' },
  },
  {
    id: 'gypsophila',
    name: { en: 'Baby’s breath (Gypsophila)', ar: 'جبسوفيلا' },
    cat: 'avoid',
    dog: 'avoid',
    note: { en: 'Mildly toxic to cats and dogs. It can cause vomiting and diarrhoea.', ar: 'سام بدرجة خفيفة للقطط والكلاب. قد يسبب القيء والإسهال.' },
  },
  {
    id: 'rose',
    name: { en: 'Roses', ar: 'الورد الجوري' },
    cat: 'low',
    dog: 'low',
    note: { en: 'Not on the usual toxic lists, but thorns can hurt the mouth and paws. Keep any fertiliser or spray away from pets.', ar: 'ليس في القوائم الشائعة للسموم، لكن الأشواك قد تجرح الفم والمخالب. أبعدي عن الحيوانات أي سماد أو رشّ.' },
  },
];
