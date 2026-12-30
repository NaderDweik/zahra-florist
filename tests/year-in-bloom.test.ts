import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrangements } from '../src/site/content';
import { stemCount } from '../src/site/logic';
import { addOrder, ORDERS_KEEP, orderRecord, readOrders, readRecapData, recapFor, SAMPLE, stemsOfLine, STORE } from '../src/features/year-in-bloom/logic';
import type { Subscription } from '../src/features/flower-subscription/logic';

const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();
const sub = (over: Partial<Subscription> = {}): Subscription => ({
  every: 7, start: '2026-01-05', stems: { rose: 3, peony: 2 }, wrap: 'kraft', skips: [], pauseUntil: null, received: [], ...over,
});

test('a custom bouquet counts its stems times the quantity, a shop arrangement its catalogue stems', () => {
  assert.equal(stemsOfLine({ id: 'custom-1', qty: 2, stems: { rose: 3, peony: 2 } }), 10);
  const a = arrangements[0];
  assert.equal(stemsOfLine({ id: a.id, qty: 3 }), stemCount(a.stems) * 3);
  assert.equal(stemsOfLine({ id: 'no-such-thing', qty: 1 }), 0);
});

test('an order record totals its lines', () => {
  const rec = orderRecord({ placedAt: at(2026, 5, 2), lines: [{ id: 'custom-1', qty: 1, stems: { rose: 4 } }, { id: 'custom-2', qty: 2, stems: { tulip: 3 } }] });
  assert.deepEqual(rec, { placedAt: at(2026, 5, 2), stems: 10 });
});

test('the order history and the last order are merged without counting an order twice', () => {
  const last = { placedAt: at(2026, 6, 1), lines: [{ id: 'custom-9', qty: 1, stems: { rose: 3 } }] };
  const hist = JSON.stringify([{ placedAt: at(2026, 3, 1), stems: 5 }, { placedAt: last.placedAt, stems: 3 }]);
  const got = readOrders(hist, JSON.stringify(last));
  assert.deepEqual(got.map((o) => o.placedAt), [at(2026, 3, 1), at(2026, 6, 1)]);
  const older = readOrders(null, JSON.stringify(last));
  assert.equal(older.length, 1, 'an order from before the history still counts once');
});

test('junk in the stored order history is ignored, field by field', () => {
  assert.deepEqual(readOrders('not json', 'also not json'), []);
  assert.deepEqual(readOrders('[{"placedAt":"x","stems":2},{"placedAt":5,"stems":-1},{"placedAt":7,"stems":4}]', null), [{ placedAt: 7, stems: 4 }]);
  assert.deepEqual(readOrders(null, '{"placedAt":9,"lines":[{"id":"a","qty":0},"x",{"id":"b","qty":2,"stems":{"rose":1}}]}'), [{ placedAt: 9, stems: 2 }]);
});

test('the history keeps the newest orders only', () => {
  let list: { placedAt: number; stems: number }[] = [];
  for (let i = 0; i < ORDERS_KEEP + 25; i++) list = addOrder(list, { placedAt: i, stems: 1 });
  assert.equal(list.length, ORDERS_KEEP);
  assert.equal(list[0].placedAt, 25);
});

test('the recap counts only this year, from orders, links and received deliveries', () => {
  const data = {
    orders: [
      { placedAt: at(2026, 2, 10), stems: 12 },
      { placedAt: at(2025, 12, 31), stems: 40 },
    ],
    sent: [{ day: '2026-07-04', stems: 6 }, { day: '2025-07-04', stems: 9 }],
    sub: sub({ received: ['2026-01-05', '2026-01-12', '2025-12-29'] }),
  };
  const r = recapFor(2026, data);
  assert.deepEqual(r, { year: 2026, stems: 12 + 6 + 5 * 2, orders: 1, links: 1, kept: 2, sample: false });
  const last = recapFor(2025, data);
  assert.equal(last.orders, 1);
  assert.equal(last.kept, 1);
  assert.equal(last.stems, 40 + 9 + 5);
});

test('with nothing saved for the year the card is the example, flagged as such', () => {
  const r = recapFor(2026, { orders: [], sent: [], sub: null });
  assert.equal(r.sample, true);
  assert.deepEqual([r.stems, r.orders, r.links, r.kept], [SAMPLE.stems, SAMPLE.orders, SAMPLE.links, SAMPLE.kept]);
  const onlyLastYear = recapFor(2026, { orders: [], sent: [{ day: '2025-01-01', stems: 3 }], sub: null });
  assert.equal(onlyLastYear.sample, true, 'data from another year does not count as this year');
});

test('one link made this year is real data, not the example', () => {
  const r = recapFor(2026, { orders: [], sent: [{ day: '2026-02-02', stems: 3 }], sub: null });
  assert.equal(r.sample, false);
  assert.equal(r.stems, 3);
});

test('the recap reads the storage keys, and bad values are dropped', () => {
  const data = readRecapData({
    [STORE.sent]: '[{"day":"2026-03-03","stems":4},{"day":"nope","stems":4}]',
    [STORE.subscription]: JSON.stringify({ every: 7, start: '2026-01-05', stems: { rose: 3 }, wrap: 'kraft', received: ['2026-01-05'] }),
    [STORE.order]: null,
    [STORE.orders]: null,
  });
  assert.equal(data.sent.length, 1);
  assert.equal(data.sub?.received.length, 1);
  assert.deepEqual(data.orders, []);
});
