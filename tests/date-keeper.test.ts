import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil } from '../src/site/dates';
import { MAX_DATES, NAME_MAX, addDate, countdownFor, nextDate, nudgeFor, sanitizeDates, sortDates, type DateItem } from '../src/features/date-keeper/logic';
import { en, ar } from '../src/features/date-keeper/strings';

const item = (id: string, date: string, name = id): DateItem => ({ id, name, date });

test('nudge thresholds: order today near the date, about a week out, and early when there is time', () => {
  assert.equal(nudgeFor(-1), 'past');
  assert.equal(nudgeFor(0), 'now');
  assert.equal(nudgeFor(1), 'now');
  assert.equal(nudgeFor(2), 'soon');
  assert.equal(nudgeFor(6), 'soon');
  assert.equal(nudgeFor(7), 'early');
  assert.equal(nudgeFor(60), 'early');
});

test('countdown wording changes at 0, 1, 2, 3, 10 and 11 days', () => {
  assert.equal(countdownFor(-5), 'past');
  assert.equal(countdownFor(0), 'today');
  assert.equal(countdownFor(1), 'one');
  assert.equal(countdownFor(2), 'two');
  assert.equal(countdownFor(3), 'few');
  assert.equal(countdownFor(10), 'few');
  assert.equal(countdownFor(11), 'many');
});

test('days until a date are counted across a month end and a clock change', () => {
  assert.equal(daysUntil('2027-01-01', new Date(2026, 11, 31, 23, 30)), 1);
  assert.equal(daysUntil('2026-03-29', new Date(2026, 2, 28, 12)), 1);
  assert.equal(daysUntil('2026-12-14', new Date(2026, 11, 15, 0, 1)), -1);
  assert.equal(daysUntil('2026-12-15', new Date(2026, 11, 15, 23, 59)), 0);
  assert.equal(daysUntil('2026-02-30', new Date()), null);
});

test('saved dates are checked: bad shapes, duplicates, empty names and impossible days are dropped', () => {
  const raw = [
    null,
    'text',
    { id: 'a', name: 'Mum', date: '2026-05-02' },
    { id: 'a', name: 'Copy', date: '2026-05-02' },
    { id: 'b', name: '   ', date: '2026-05-02' },
    { id: 'c', name: 'Bad day', date: '2026-02-30' },
    { id: 'd', name: 42, date: '2026-05-02' },
    { id: '', name: 'No id', date: '2026-05-02' },
    { id: 'e', name: 'Anniversary', date: '2026-06-01' },
  ];
  assert.deepEqual(sanitizeDates(raw).map((i) => i.id), ['a', 'e']);
  assert.deepEqual(sanitizeDates('not a list'), []);
  assert.deepEqual(sanitizeDates(undefined), []);
});

test('the list is capped, and a name longer than the limit is cut', () => {
  const many = Array.from({ length: MAX_DATES + 5 }, (_, i) => ({ id: `i${i}`, name: 'x', date: '2026-01-01' }));
  assert.equal(sanitizeDates(many).length, MAX_DATES);
  const long = sanitizeDates([{ id: 'l', name: 'y'.repeat(200), date: '2026-01-01' }])[0];
  assert.equal(long.name.length, NAME_MAX);
});

test('adding a date needs a name and a real date, and stops at the cap', () => {
  const list: DateItem[] = [];
  assert.equal(addDate(list, '   ', '2026-05-02', 'x').error, 'name');
  assert.equal(addDate(list, 'Mum', '2026-02-31', 'x').error, 'date');
  assert.equal(addDate(list, 'Mum', '', 'x').error, 'date');
  const ok = addDate(list, '  Mum\n birthday ', '2026-05-02', 'x');
  assert.equal(ok.error, undefined);
  assert.deepEqual(ok.list, [{ id: 'x', name: 'Mum birthday', date: '2026-05-02' }]);
  assert.equal(list.length, 0, 'the input list is not changed');
  const full = Array.from({ length: MAX_DATES }, (_, i) => item(`i${i}`, '2026-01-01'));
  assert.equal(addDate(full, 'Mum', '2026-05-02', 'x').error, 'full');
});

test('a saved date comes back every year, today included, and 29 February still works in short years', () => {
  const now = new Date(2026, 11, 15, 10);
  assert.equal(nextDate('1961-03-04', now), '2027-03-04');
  assert.equal(nextDate('1961-12-20', now), '2026-12-20');
  assert.equal(nextDate('2025-12-15', now), '2026-12-15');
  assert.equal(nextDate('2026-12-14', now), '2027-12-14');
  assert.equal(nextDate('2028-05-01', now), '2028-05-01');
  assert.equal(nextDate('2024-02-29', now), '2027-02-28');
  assert.equal(nextDate('2024-02-29', new Date(2028, 0, 5)), '2028-02-29');
});

test('coming dates come first, soonest first, and passed dates go last', () => {
  const now = new Date(2026, 11, 15, 10);
  const sorted = sortDates([
    item('old', '2026-12-01'),
    item('late', '2027-02-01'),
    item('today', '2026-12-15'),
    item('soon', '2026-12-20'),
  ], now).map((i) => i.id);
  assert.deepEqual(sorted, ['today', 'soon', 'late', 'old']);
});

test('the Arabic copy has the same keys, Arabic letters, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar.countdown).sort(), Object.keys(en.countdown).sort());
  assert.deepEqual(Object.keys(ar.nudge).sort(), Object.keys(en.nudge).sort());
  for (const text of [ar.title, ar.add, ar.countdown.few, ar.nudge.now]) assert.match(text, /[؀-ۿ]/);
  for (const text of [...Object.values(en.nudge), ...Object.values(ar.nudge), ...Object.values(en.countdown)]) {
    assert.doesNotMatch(text, /—/);
  }
});
