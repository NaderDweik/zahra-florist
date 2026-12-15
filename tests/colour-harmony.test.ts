import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stems } from '../src/site/content';
import { MAX_PER_TYPE, MAX_STEMS, addCounts } from '../src/site/logic';
import { harmonise, hueGap, isNeutral, parseHex, parsePalette, suggestCounts, toHsl } from '../src/features/colour-harmony/logic';
import { en, ar } from '../src/features/colour-harmony/strings';

const ids = (list: { stem: { id: string } }[]) => list.map((m) => m.stem.id);

test('hex codes parse with or without the hash, in short and long form, and reject the rest', () => {
  assert.deepEqual(parseHex('#ff0000'), { r: 255, g: 0, b: 0 });
  assert.deepEqual(parseHex('00ff00'), { r: 0, g: 255, b: 0 });
  assert.deepEqual(parseHex('#FFF'), { r: 255, g: 255, b: 255 });
  assert.deepEqual(parseHex('  #b8325f '), { r: 0xb8, g: 0x32, b: 0x5f });
  for (const bad of ['', '#', '#ffff', '#gg0000', 'red', '#1234567', 'rgb(1,2,3)']) assert.equal(parseHex(bad), null, bad);
});

test('a palette is read from commas or spaces, and each failure has its own reason', () => {
  const ok = parsePalette('#b8325f, #f6d5d1 #fff');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.colours.length, 3);
  assert.deepEqual(parsePalette('  ,  ;'), { ok: false, reason: 'empty' });
  assert.deepEqual(parsePalette('#b8325f, blue'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parsePalette('#111, #222, #333, #444'), { ok: false, reason: 'many' });
});

test('hue and lightness come out right for pure colours and greys', () => {
  assert.equal(Math.round(toHsl({ r: 255, g: 0, b: 0 }).h), 0);
  assert.equal(Math.round(toHsl({ r: 0, g: 0, b: 255 }).h), 240);
  assert.equal(Math.round(toHsl({ r: 0, g: 255, b: 0 }).h), 120);
  assert.equal(toHsl({ r: 128, g: 128, b: 128 }).s, 0);
  assert.equal(hueGap(350, 10), 20, 'wraps past 360');
  assert.equal(hueGap(0, 180), 180);
});

test('near-white and cream stems are neutral, and muted green is not', () => {
  const neutralIds = stems.filter((s) => isNeutral(toHsl(parseHex(s.color)!))).map((s) => s.id);
  assert.deepEqual(neutralIds.sort(), ['gypsophila', 'lily']);
  assert.equal(isNeutral(toHsl(parseHex('#8fae91')!)), false, 'eucalyptus is a real green');
});

test('a pink palette in the same family matches roses, peonies and tulips, not eucalyptus', () => {
  const pink = [parseHex('#b8325f')!];
  const found = ids(harmonise(pink, 'similar'));
  assert.ok(found.includes('rose') && found.includes('peony'), 'roses and peonies sit next to deep pink');
  assert.ok(!found.includes('eucalyptus'), 'green is not in the same family as pink');
});

test('the opposite rule finds greens for a plum palette, and the similar rule does not', () => {
  const plum = [parseHex('#a03d9c')!];
  assert.ok(ids(harmonise(plum, 'contrast')).includes('eucalyptus'));
  assert.ok(!ids(harmonise(plum, 'similar')).includes('eucalyptus'));
});

test('neutral stems always match, and come after the coloured matches', () => {
  const list = harmonise([parseHex('#b8325f')!], 'similar');
  const order = ids(list);
  assert.ok(order.includes('lily') && order.includes('gypsophila'), 'white stems go with any colour');
  const firstNeutral = list.findIndex((m) => m.neutral);
  assert.ok(firstNeutral > 0, 'some coloured stems come first');
  assert.ok(list.slice(firstNeutral).every((m) => m.neutral), 'neutrals are at the end');
  for (let i = 1; i < firstNeutral; i++) assert.ok(list[i - 1].gap <= list[i].gap, 'coloured matches are closest first');
});

test('several palette colours widen the match, and a custom catalogue is respected', () => {
  const one = ids(harmonise([parseHex('#b8325f')!], 'similar'));
  const two = ids(harmonise([parseHex('#b8325f')!, parseHex('#f0a862')!], 'similar'));
  assert.ok(two.includes('ranunculus') && !one.includes('ranunculus'));
  assert.deepEqual(ids(harmonise([parseHex('#b8325f')!], 'similar', [stems[0]])), ['rose']);
});

test('suggested counts give four of each flower and three of each filler', () => {
  const counts = suggestCounts(harmonise([parseHex('#b8325f')!], 'similar'));
  assert.equal(counts.rose, 4);
  for (const [id, n] of Object.entries(counts)) {
    const stem = stems.find((s) => s.id === id)!;
    assert.equal(n, stem.filler ? 3 : 4, id);
  }
});

test('adding suggestions stops at the per-flower and total limits and ignores unknown stems', () => {
  const full = addCounts({ rose: MAX_PER_TYPE - 1 }, { rose: 5, tulip: 2, mystery: 9 });
  assert.equal(full.counts.rose, MAX_PER_TYPE);
  assert.equal(full.counts.tulip, 2);
  assert.equal(full.counts.mystery, undefined);
  assert.equal(full.added, 3);

  const crowded = addCounts({ rose: 20, peony: 20 }, { tulip: 10, lily: 10 });
  const total = Object.values(crowded.counts).reduce((n, v) => n + v, 0);
  assert.equal(total, MAX_STEMS);
  assert.equal(crowded.added, 0);
});

test('bad counts from the page are ignored, not written into the bouquet', () => {
  const r = addCounts({}, { rose: Number.NaN, peony: -4, tulip: 2.7 });
  assert.deepEqual(r.counts, { tulip: 2 });
  assert.equal(r.added, 2);
});

test('the Arabic copy has the same shape, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.rules).sort(), Object.keys(en.rules).sort());
  for (const text of [en.lead, ar.lead, en.note, ar.note, en.summary, ar.summary]) assert.doesNotMatch(text, /—/);
  assert.match(ar.title, /[؀-ۿ]/);
});
