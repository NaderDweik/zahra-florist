import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stems, type Stem } from '../src/site/content';
import { SEASONS, bestValueIn, inBloom } from '../src/features/season-calendar/logic';
import { en, ar } from '../src/features/season-calendar/strings';

test('every stem has months and peak months, with valid, unique month numbers', () => {
  for (const s of stems) {
    const season = SEASONS[s.id];
    assert.ok(season, `${s.id} needs a season`);
    for (const list of [season.months, season.peak]) {
      assert.equal(new Set(list).size, list.length, `${s.id} repeats a month`);
      for (const m of list) assert.ok(Number.isInteger(m) && m >= 1 && m <= 12, `${s.id} month ${m}`);
    }
    for (const p of season.peak) assert.ok(season.months.includes(p), `${s.id} peaks outside its season (${p})`);
  }
});

test('every month has at least one flower in bloom, so no month looks empty', () => {
  for (let m = 1; m <= 12; m++) assert.ok(inBloom(m).length > 0, `month ${m}`);
});

test('a month lists only stems in season, in catalogue order, and marks the peak ones', () => {
  const may = inBloom(5);
  assert.ok(may.some((b) => b.stem.id === 'peony' && b.best), 'peony is at its best in May');
  const mayIds = may.map((b) => b.stem.id);
  assert.deepEqual(mayIds, stems.map((s) => s.id).filter((id) => mayIds.includes(id)));

  const feb = inBloom(2).map((b) => b.stem.id);
  assert.ok(feb.includes('ranunculus') && feb.includes('tulip'));
  assert.ok(!feb.includes('peony'), 'peonies are not in bloom in February');
  assert.ok(!feb.includes('lily'), 'lilies are not in bloom in February');
});

test('best value is only the peak stems of that month', () => {
  assert.deepEqual(bestValueIn(6).map((s) => s.id).sort(), ['gypsophila', 'lily']);
  assert.ok(!bestValueIn(12).some((s) => s.id === 'tulip'));
});

test('bad months give an empty list, including non-numbers and fractions', () => {
  for (const m of [0, 13, -1, 1.5, Number.NaN, 99]) assert.deepEqual(inBloom(m), []);
});

test('a custom catalogue limits the result, and unknown stems are ignored', () => {
  const only: Stem[] = [stems.find((s) => s.id === 'tulip')!, { ...stems[0], id: 'mystery' }];
  assert.deepEqual(inBloom(3, only).map((b) => b.stem.id), ['tulip']);
  assert.deepEqual(inBloom(10, [{ ...stems[0], id: 'constructor' }]), []);
});

test('the Arabic copy has the same shape, twelve month names, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.equal(ar.months.length, 12);
  assert.equal(en.months.length, 12);
  assert.match(ar.months[0], /[؀-ۿ]/);
  for (const text of [en.intro, ar.intro, en.footnote, ar.footnote]) assert.doesNotMatch(text, /—/);
});
