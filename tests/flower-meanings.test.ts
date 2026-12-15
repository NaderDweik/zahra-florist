import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stems } from '../src/site/content';
import { PAIRINGS, pairingsFor, needsCatWarning } from '../src/features/flower-meanings/logic';
import { en, ar } from '../src/features/flower-meanings/strings';

const allText = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(allText) : [];

test('every stem has at least two pairings, all of them real other stems, no repeats', () => {
  const ids = new Set(stems.map((s) => s.id));
  for (const s of stems) {
    const list = PAIRINGS[s.id];
    assert.ok(list && list.length >= 2, `${s.id} needs pairings`);
    assert.equal(new Set(list).size, list.length, `${s.id} repeats a pairing`);
    for (const p of list) {
      assert.ok(ids.has(p), `${s.id} pairs with unknown stem ${p}`);
      assert.notEqual(p, s.id);
    }
  }
});

test('pairingsFor returns catalogue stems in catalogue order and never the flower itself', () => {
  const got = pairingsFor('rose').map((s) => s.id);
  assert.deepEqual(got, stems.map((s) => s.id).filter((id) => PAIRINGS.rose.includes(id)));
  assert.ok(!got.includes('rose'));
});

test('unknown ids, including prototype names, have no pairings and no warning', () => {
  assert.deepEqual(pairingsFor('not-a-stem'), []);
  assert.deepEqual(pairingsFor('constructor'), []);
  assert.deepEqual(pairingsFor('__proto__'), []);
  assert.equal(needsCatWarning('constructor'), false);
});

test('pairings only use the catalogue passed in', () => {
  const only = [stems.find((s) => s.id === 'peony')!, stems.find((s) => s.id === 'gypsophila')!];
  assert.deepEqual(pairingsFor('peony', only).map((s) => s.id), ['gypsophila']);
});

test('only lilies carry the cat warning', () => {
  assert.equal(needsCatWarning('lily'), true);
  for (const s of stems.filter((x) => x.id !== 'lily')) assert.equal(needsCatWarning(s.id), false, s.id);
});

test('every stem has a meaning in English and in Arabic', () => {
  for (const s of stems) {
    assert.ok(en.flowers[s.id], `en meaning for ${s.id}`);
    assert.ok(ar.flowers[s.id], `ar meaning for ${s.id}`);
  }
});

test('Arabic copy is Arabic and no copy uses em dashes', () => {
  for (const text of allText(ar)) assert.doesNotMatch(text, /—/);
  for (const text of allText(en)) assert.doesNotMatch(text, /—/);
  for (const text of [ar.title, ar.lead, ar.add, ar.catWarning]) assert.match(text, /[؀-ۿ]/);
});
