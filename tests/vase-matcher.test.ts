import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stems } from '../src/site/content';
import { MAX_PER_TYPE, MAX_STEMS, MIN_STEMS, addCounts } from '../src/site/logic';
import { HEIGHT_RANGE, OPENING_RANGE, advise, mixFor, parseCm, stemCapacity, stemLength } from '../src/features/vase-matcher/logic';
import { en, ar } from '../src/features/vase-matcher/strings';

const total = (c: Record<string, number>) => Object.values(c).reduce((n, v) => n + v, 0);

test('measurements accept a comma or a point, and reject empty, text and out-of-range values', () => {
  assert.equal(parseCm('30', HEIGHT_RANGE), 30);
  assert.equal(parseCm(' 12,5 ', HEIGHT_RANGE), 12.5);
  assert.equal(parseCm('', HEIGHT_RANGE), null);
  assert.equal(parseCm('tall', HEIGHT_RANGE), null);
  assert.equal(parseCm('2.9', HEIGHT_RANGE), null, 'below the height range');
  assert.equal(parseCm('100.1', HEIGHT_RANGE), null, 'above the height range');
  assert.equal(parseCm('Infinity', OPENING_RANGE), null);
  assert.equal(parseCm('0', OPENING_RANGE), null, 'an opening must be at least 1 cm');
});

test('stem capacity grows with the opening and is never negative', () => {
  assert.equal(stemCapacity(9.42), 9, 'a 9.42 cm opening is about 31 cm around the rim, so 3 cm per stem gives 9');
  assert.ok(stemCapacity(20) > stemCapacity(10));
  assert.equal(stemCapacity(0), 0);
});

test('stem length is 1.5 to 2 times the taller of height and width, rounded to 5 cm', () => {
  assert.deepEqual(stemLength(30, 8), { low: 45, high: 60 }, 'a tall vase follows its height');
  assert.deepEqual(stemLength(10, 20), { low: 30, high: 40 }, 'a wide bowl follows its width');
  assert.deepEqual(stemLength(1, 1), { low: 5, high: 5 }, 'never below 5 cm');
  const { low, high } = stemLength(27, 9);
  assert.equal(low % 5, 0);
  assert.equal(high % 5, 0);
  assert.ok(low < high);
});

test('a vase that fits a bouquet gives a count and a length', () => {
  const v = advise(30, 12);
  assert.equal(v.kind, 'ok');
  if (v.kind === 'ok') {
    assert.equal(v.stems, stemCapacity(12));
    assert.ok(v.stems >= MIN_STEMS && v.stems <= MAX_STEMS);
    assert.deepEqual([v.low, v.high], [45, 60]);
  }
});

test('a narrow opening says so, and still gives a length', () => {
  const v = advise(15, 2);
  assert.equal(v.kind, 'tooNarrow');
  if (v.kind === 'tooNarrow') assert.ok(v.stems < MIN_STEMS);
});

test('a wide vase is capped at what the builder holds, and says so', () => {
  const v = advise(20, 50);
  assert.equal(v.kind, 'tooLarge');
  if (v.kind === 'tooLarge') assert.equal(v.stems, MAX_STEMS);
});

test('the mix for a count adds up to that count, with a main flower and filler', () => {
  for (let n = MIN_STEMS; n <= MAX_STEMS; n++) {
    const mix = mixFor(n, 'rose');
    assert.equal(total(mix), n, `total for ${n}`);
    assert.ok((mix.rose ?? 0) <= MAX_PER_TYPE, `roses over the limit at ${n}`);
    assert.ok(mix.rose >= Math.ceil(n * 0.75) || mix.rose === MAX_PER_TYPE, `main flower too few at ${n}`);
    assert.ok(Object.keys(mix).every((id) => stems.some((s) => s.id === id)), 'only real stems');
  }
});

test('the mix uses the chosen flower, and falls back to a rose for filler or unknown ids', () => {
  assert.ok(mixFor(8, 'peony').peony > 0);
  assert.equal(mixFor(8, 'eucalyptus').rose, 6, 'filler cannot be the main flower');
  assert.equal(mixFor(8, 'mystery').rose, 6);
  assert.deepEqual(mixFor(0, 'rose'), {});
  assert.deepEqual(mixFor(-3, 'rose'), {});
});

test('a mix handed to the builder replaces the draft and respects the builder limits', () => {
  const mix = mixFor(MAX_STEMS, 'rose');
  const replaced = addCounts({}, mix);
  assert.equal(replaced.added, MAX_STEMS);
  assert.deepEqual(replaced.counts, mix);
  const onTop = addCounts({ tulip: 15 }, mix);
  assert.ok(total(onTop.counts) <= MAX_STEMS);
});

test('the Arabic copy has the same shape, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  for (const text of [en.lead, ar.lead, en.tooLarge, ar.tooLarge, en.note, ar.note]) assert.doesNotMatch(text, /—/);
  assert.match(ar.title, /[؀-ۿ]/);
});
