import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addSent, checkNote, decodeBouquet, encodeBouquet, hasContactNumber, lines, petalPlan, PETALS, readDraft, readSent, LINK_LIMIT } from '../src/features/digital-bouquet/logic';

const good = { stems: { rose: 3, eucalyptus: 1 }, wrap: 'silk', note: 'كل عام وأنتِ بخير ❤ Happy day' };

test('a bouquet survives the link, including Arabic and emoji in the note', () => {
  const code = encodeBouquet(good);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeBouquet(code), { ok: true, bouquet: good });
});

test('a broken or hand-edited link is refused, not thrown', () => {
  assert.deepEqual(decodeBouquet('not base64!'), { ok: false, why: 'broken' });
  assert.deepEqual(decodeBouquet('a'), { ok: false, why: 'broken' });
  assert.deepEqual(decodeBouquet(''), { ok: false, why: 'broken' });
  const raw = Buffer.from('{"v":2,"s":{"rose":3},"w":"kraft","n":""}').toString('base64url');
  assert.deepEqual(decodeBouquet(raw), { ok: false, why: 'broken' });
  const notJson = Buffer.from('nope').toString('base64url');
  assert.deepEqual(decodeBouquet(notJson), { ok: false, why: 'broken' });
});

test('stems, counts and wraps are checked one by one', () => {
  const pack = (o: object) => Buffer.from(JSON.stringify({ v: 1, w: 'kraft', n: '', ...o })).toString('base64url');
  assert.equal((decodeBouquet(pack({ s: { cactus: 3 } })) as { why: string }).why, 'stems');
  assert.equal((decodeBouquet(pack({ s: { rose: 0, peony: 3 } })) as { why: string }).why, 'stems');
  assert.equal((decodeBouquet(pack({ s: { rose: 2.5, peony: 2 } })) as { why: string }).why, 'stems');
  assert.equal((decodeBouquet(pack({ s: { rose: 21 } })) as { why: string }).why, 'stems');
  assert.equal((decodeBouquet(pack({ s: { rose: 2 } })) as { why: string }).why, 'stems', 'below the minimum of 3 stems');
  assert.equal((decodeBouquet(pack({ s: { rose: 40, peony: 1 } })) as { why: string }).why, 'stems', 'over 40 stems');
  assert.equal((decodeBouquet(pack({ s: {}, })) as { why: string }).why, 'empty');
  assert.equal((decodeBouquet(pack({ s: { rose: 3 }, w: 'plastic' })) as { why: string }).why, 'wrap');
});

test('a phone number in the note is refused, both in links and when making one', () => {
  assert.equal(hasContactNumber('call 0791234567'), true);
  assert.equal(hasContactNumber('+962 79 123 4567'), true);
  assert.equal(hasContactNumber('٠٧٩١٢٣٤٥٦٧'), true);
  assert.equal(hasContactNumber('Happy birthday, see you in 2026 at noon'), false);
  assert.equal(hasContactNumber('Room 12 on floor 3'), false);
  assert.equal(checkNote('ring 0791234567'), 'contact');
  const raw = Buffer.from(JSON.stringify({ v: 1, s: { rose: 3 }, w: 'kraft', n: 'ring 0791234567' })).toString('base64url');
  assert.deepEqual(decodeBouquet(raw), { ok: false, why: 'contact' });
});

test('the note limit counts characters, not UTF-16 units', () => {
  assert.equal(checkNote('😀'.repeat(160)), null);
  assert.equal(checkNote('😀'.repeat(161)), 'note');
  assert.equal(checkNote('a'.repeat(161)), 'note');
});

test('a link stays within 2 KB even with a full note and all types', () => {
  const full = { stems: { rose: 20, peony: 20 }, wrap: 'box', note: 'ع'.repeat(160) };
  assert.ok(encodeBouquet(full).length < LINK_LIMIT);
  assert.ok(decodeBouquet('x'.repeat(LINK_LIMIT + 1)).ok === false);
});

test('petals alternate between types so every colour shows, capped at the petal count', () => {
  assert.deepEqual(petalPlan({ rose: 2, peony: 2, eucalyptus: 1 }), ['rose', 'peony', 'rose', 'peony', 'eucalyptus']);
  const many = petalPlan({ rose: 20, tulip: 20 });
  assert.equal(many.length, PETALS);
  assert.ok(many.includes('rose') && many.includes('tulip'));
});

test('a draft in storage is sanitised field by field', () => {
  assert.deepEqual(readDraft(null).stems, {});
  assert.deepEqual(readDraft('garbage').stems, {});
  assert.deepEqual(readDraft('{"stems":{"rose":3,"cactus":4,"peony":-1,"tulip":2.5},"wrap":"silk"}'),
    { stems: { rose: 3 }, wrap: 'silk', note: '' });
  assert.equal(readDraft('{"stems":{"rose":3},"wrap":"neon"}').wrap, 'kraft');
});

test('lines follow the catalogue order and the language asked for', () => {
  assert.deepEqual(lines({ eucalyptus: 1, rose: 2 }, 'en').map((l) => [l.id, l.n]), [['rose', 2], ['eucalyptus', 1]]);
  assert.equal(lines({ rose: 1 }, 'ar')[0].name, 'ورد جوري');
});

test('links made are kept with a day and a count, and junk is dropped', () => {
  let list = addSent([], { day: '2026-12-01', stems: 5 });
  for (let i = 0; i < 300; i++) list = addSent(list, { day: '2026-12-02', stems: 3 });
  assert.equal(list.length, 200);
  assert.deepEqual(readSent('[{"day":"2026-02-30x","stems":3},{"day":"2026-03-04","stems":0},{"day":"2026-03-05","stems":4}]'),
    [{ day: '2026-03-05', stems: 4 }]);
  assert.deepEqual(readSent('not json'), []);
});
