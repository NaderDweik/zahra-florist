import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrangements } from '../src/site/content';
import { MAX_COMPARE, MIN_COMPARE, SCENT, bestIn, scentOf, summarise, type Entry } from '../src/features/compare-bouquets/logic';
import { en, ar } from '../src/features/compare-bouquets/strings';

const byId = (id: string) => arrangements.find((a) => a.id === id)!;
const entry = (id: string, price: number, high: number | null): Entry => ({
  id,
  stems: 10,
  price,
  life: high === null ? null : { low: high - 3, high },
  scent: 'none',
});

test('every stem has a scent level, and the levels are the three known ones', () => {
  for (const id of ['rose', 'peony', 'ranunculus', 'tulip', 'lily', 'eucalyptus', 'gypsophila']) {
    assert.ok(['none', 'light', 'strong'].includes(SCENT[id]), id);
  }
});

test('a bouquet smells as strong as its strongest stem, and unknown or empty counts have no scent', () => {
  assert.equal(scentOf({ tulip: 12 }), 'none');
  assert.equal(scentOf({ tulip: 12, rose: 2 }), 'light');
  assert.equal(scentOf({ rose: 6, lily: 1 }), 'strong');
  assert.equal(scentOf({ lily: 0 }), 'none', 'zero stems do not count');
  assert.equal(scentOf({ mystery: 5, constructor: 3 }), 'none');
});

test('a summary reads the stems, price, vase life and scent of a ready arrangement', () => {
  const quiet = summarise(byId('quiet-lily'));
  assert.equal(quiet.stems, 18, 'six lilies, eight baby’s breath, four eucalyptus');
  assert.equal(quiet.price, 42);
  assert.equal(quiet.scent, 'strong', 'lilies set the scent');
  assert.deepEqual(quiet.life, { low: 7, high: 10 }, 'the shortest-lived stem sets the pace');

  const tulips = summarise(byId('tulip-thanks'));
  assert.deepEqual(tulips.life, { low: 5, high: 7 });
  assert.equal(tulips.scent, 'none');
});

test('the cheapest bouquet is marked, and ties are all marked', () => {
  const r = bestIn([entry('a', 30, 7), entry('b', 22, 7), entry('c', 22, 10)]);
  assert.deepEqual(r.cheapest, ['b', 'c']);
  assert.deepEqual(r.longest, ['c']);
});

test('the longest vase life is judged on its high end, and bouquets without a life are not marked', () => {
  const r = bestIn([entry('a', 30, 7), entry('b', 40, null), entry('c', 50, 10)]);
  assert.deepEqual(r.longest, ['c']);
  assert.deepEqual(r.cheapest, ['a']);
});

test('nothing is marked when every bouquet is the same, or when there are too few to compare', () => {
  assert.deepEqual(bestIn([entry('a', 30, 7), entry('b', 30, 7)]), { cheapest: [], longest: [] });
  assert.deepEqual(bestIn([entry('a', 30, 7)]), { cheapest: [], longest: [] });
  assert.deepEqual(bestIn([]), { cheapest: [], longest: [] });
});

test('the comparison allows two or three at a time, and the catalogue has enough to compare', () => {
  assert.ok(MIN_COMPARE === 2 && MAX_COMPARE === 3);
  assert.ok(arrangements.length >= MAX_COMPARE + 1, 'a visitor can always leave one out');
});

test('the Arabic copy has the same shape, units and no em dashes', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.scentLevel).sort(), Object.keys(en.scentLevel).sort());
  assert.deepEqual(Object.keys(ar.best).sort(), Object.keys(en.best).sort());
  for (const text of [en.lead, ar.lead, en.note, ar.note, en.max, ar.max]) assert.doesNotMatch(text, /—/);
});
