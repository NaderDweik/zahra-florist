import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrangements, stems } from '../src/site/content';
import { PETS, PET_LEVELS, WARNINGS, isPetSafe, levelFor, worstLevel } from '../src/features/pet-safe/logic';
import { en, ar } from '../src/features/pet-safe/strings';

const byId = (id: string) => arrangements.find((a) => a.id === id)!;

test('every stem in the shop has an explicit level for cats and for dogs, not a guessed default', () => {
  for (const s of stems) {
    assert.ok(PET_LEVELS[s.id], `${s.id} needs a level`);
    for (const pet of PETS) assert.ok(['low', 'check', 'avoid'].includes(PET_LEVELS[s.id][pet]), `${s.id} ${pet}`);
  }
});

test('only roses are marked low, because they are not on the usual toxic lists', () => {
  const low = Object.entries(PET_LEVELS).filter(([, v]) => v.cat === 'low' || v.dog === 'low').map(([k]) => k);
  assert.deepEqual(low, ['rose']);
});

test('stems on the ASPCA toxic lists are marked toxic for both pets, never safe', () => {
  for (const id of ['peony', 'ranunculus', 'tulip', 'gypsophila', 'eucalyptus']) {
    assert.equal(levelFor(id, 'cat'), 'avoid', `${id} cat`);
    assert.equal(levelFor(id, 'dog'), 'avoid', `${id} dog`);
  }
  assert.equal(levelFor('lily', 'cat'), 'avoid');
  assert.notEqual(levelFor('lily', 'dog'), 'low');
});

test('lilies and eucalyptus are toxic, and a flower with no entry counts as one to check', () => {
  assert.equal(levelFor('lily', 'cat'), 'avoid', 'lilies are very toxic to cats');
  assert.equal(levelFor('eucalyptus', 'dog'), 'avoid');
  assert.equal(levelFor('lily', 'dog'), 'check', 'lilies are not marked toxic for dogs here, so ask a vet');
  assert.equal(levelFor('mystery', 'cat'), 'check');
  assert.equal(levelFor('constructor', 'dog'), 'check', 'object keys never pass as known flowers');
});

test('a bouquet is as risky as its worst stem, and empty counts do not add risk', () => {
  assert.equal(worstLevel({ rose: 12 }), 'low');
  assert.equal(worstLevel({ rose: 12, tulip: 1 }), 'avoid');
  assert.equal(worstLevel({ rose: 12, mystery: 1 }), 'check');
  assert.equal(worstLevel({ rose: 6, eucalyptus: 2 }), 'avoid');
  assert.equal(worstLevel({ eucalyptus: 0, rose: 3 }), 'low', 'zero stems are not in the bouquet');
  assert.equal(worstLevel({}), 'low');
});

test('the filter hides every bouquet with a toxic stem, and keeps those to check', () => {
  assert.equal(isPetSafe(byId('blush-dozen').stems), true);
  assert.equal(isPetSafe(byId('tulip-thanks').stems), false, 'tulips are toxic to cats and dogs');
  assert.equal(isPetSafe(byId('little-cloud').stems), false, 'peonies and baby’s breath are toxic');
  assert.equal(isPetSafe({ rose: 3, mystery: 2 }), true, 'an unknown stem is to check, shown with a note');
  assert.equal(isPetSafe(byId('quiet-lily').stems), false, 'lilies are toxic to cats');
  assert.equal(isPetSafe(byId('garden-mix').stems), false, 'eucalyptus is toxic');
});

test('the shop filter keeps exactly the bouquets without a toxic stem', () => {
  const kept = arrangements.filter((a) => isPetSafe(a.stems)).map((a) => a.id).sort();
  assert.deepEqual(kept, ['blush-dozen']);
  for (const a of arrangements) {
    if (kept.includes(a.id)) continue;
    assert.ok(Object.keys(a.stems).some((id) => PETS.some((p) => levelFor(id, p) === 'avoid')), a.id);
  }
});

test('the warning list covers true lilies and daylilies, with both pets and notes in both languages', () => {
  const ids = WARNINGS.map((w) => w.id);
  assert.ok(ids.includes('lily') && ids.includes('daylily'));
  assert.equal(WARNINGS.find((w) => w.id === 'daylily')!.cat, 'avoid');
  for (const w of WARNINGS) {
    assert.ok(w.name.en && w.name.ar && w.note.en && w.note.ar, w.id);
    assert.doesNotMatch(w.note.en, /—/);
  }
  const lilyNote = WARNINGS.find((w) => w.id === 'lily')!.note.en;
  assert.match(lilyNote, /pollen/, 'pollen and vase water are called out');
});

test('the Arabic copy has the same shape, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.level).sort(), Object.keys(en.level).sort());
  for (const text of [en.lead, ar.lead, en.call, ar.call, en.disclaimer, ar.disclaimer]) assert.doesNotMatch(text, /—/);
  assert.match(en.call, /call a vet at once/);
  assert.match(ar.call, /فوراً/);
});
