import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stems } from '../src/site/content';
import { careDay, dayDate, phaseFor, plan, tasksFor, unitFor, vaseLife, VASE_DAYS } from '../src/features/vase-life/logic';
import { en, ar } from '../src/features/vase-life/strings';

test('a single flower gives its own range', () => {
  assert.deepEqual(vaseLife([{ rose: 5 }]), { low: 7, high: 10 });
  assert.deepEqual(vaseLife([{ eucalyptus: 3 }]), { low: 14, high: 21 });
});

test('a mix is limited by the shortest-lived flowers, not the longest', () => {
  assert.deepEqual(vaseLife([{ rose: 4, eucalyptus: 2 }]), { low: 7, high: 10 });
  assert.deepEqual(vaseLife([{ tulip: 2 }, { rose: 2 }]), { low: 5, high: 7 });
});

test('zero counts, unknown ids and prototype names are ignored', () => {
  assert.equal(vaseLife([{ rose: 0 }]), null);
  assert.equal(vaseLife([]), null);
  assert.equal(vaseLife([{ 'not-a-flower': 3 }]), null);
  assert.equal(vaseLife([{ constructor: 2 }]), null);
  assert.deepEqual(vaseLife([{ constructor: 2, peony: 1 }]), { low: 5, high: 7 });
});

test('every stem in the catalogue has a range, and low never exceeds high', () => {
  for (const s of stems) {
    const r = VASE_DAYS[s.id];
    assert.ok(r, `${s.id} needs a vase life`);
    assert.ok(r.low >= 1 && r.low <= r.high, `${s.id} range`);
  }
  const ids = stems.map((s) => s.id);
  for (const a of ids) for (const b of ids) {
    const r = vaseLife([{ [a]: 1, [b]: 1 }])!;
    assert.ok(r.low <= r.high);
  }
});

test('dates are calendar days, and impossible dates are refused', () => {
  assert.equal(dayDate('2026-02-31'), null);
  assert.equal(dayDate('2026-13-01'), null);
  assert.equal(dayDate('15/12/2026'), null);
  assert.equal(dayDate('2026-12-15')!.getDate(), 15);
});

test('day counting is right across the end of a month and a clock change', () => {
  assert.equal(careDay('2026-03-28', new Date(2026, 2, 28, 0, 5)), 1);
  assert.equal(careDay('2026-03-28', new Date(2026, 3, 4, 23, 59)), 8);
  assert.equal(careDay('2026-12-31', new Date(2027, 0, 1, 9)), 2);
});

test('the delivery day is day 1, and days before it are not started', () => {
  assert.equal(careDay('2026-12-15', new Date(2026, 11, 15, 22)), 1);
  assert.equal(careDay('2026-12-15', new Date(2026, 11, 14, 8)), 0);
  assert.equal(careDay('2026-12-15', new Date(2026, 11, 10, 8)), -4);
  assert.equal(careDay('not a date', new Date()), null);
});

test('phases change at the edges of the range', () => {
  const r = { low: 5, high: 7 };
  assert.equal(phaseFor(0, r), 'before');
  assert.equal(phaseFor(1, r), 'active');
  assert.equal(phaseFor(7, r), 'active');
  assert.equal(phaseFor(8, r), 'over');
});

test('the plan covers every day to the high end, with set-up first and faded-flower checks from the low end', () => {
  const p = plan({ low: 5, high: 7 });
  assert.equal(p.length, 7);
  assert.deepEqual(p[0].tasks, ['setup']);
  assert.ok(p.every((d) => d.tasks.length >= 1));
  assert.deepEqual(p.filter((d) => d.tasks.includes('check')).map((d) => d.day), [5, 6, 7]);
  assert.deepEqual(tasksFor(2, 5), ['water']);
  assert.deepEqual(tasksFor(3, 5), ['top']);
});

test('Arabic counts use the right word for small and large numbers', () => {
  const units = ar.units;
  assert.equal(unitFor(7, units), 'أيام');
  assert.equal(unitFor(10, units), 'أيام');
  assert.equal(unitFor(21, units), 'يوماً');
});

test('Arabic copy has the same keys as English, Arabic letters, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar.tasks).sort(), Object.keys(en.tasks).sort());
  for (const text of [ar.title, ar.intro, ar.tasks.setup, ar.catNote]) {
    assert.match(text, /[؀-ۿ]/);
  }
  for (const text of [...Object.values(en.tasks), ...Object.values(ar.tasks), ar.intro, en.intro]) {
    assert.doesNotMatch(text, /—/);
  }
});
