import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csv, percent, report } from '../api/src/report';
import { addDays } from '../api/src/rules';
import { site } from '../api/src/site';
import type { Booking, Row } from '../api/src/store';
import { exampleBookings } from '../src/features/api-client/examples';
import { NOW, stores } from './support/stores';
import { desk } from './support/staff';

const item = site.items[0];
const day = '2027-03-02';
const b = (over: Partial<Booking>): Booking => ({ code: 'c', item: item.id, day, time: item.times[0], seat: 1, status: 'done', name: 'N', phone: '+962790000001', lang: 'en', fils: 1500, note: '', created: '', ...over });

test('a report counts places once and income only from people who came', () => {
  const r = report([b({}), b({ seat: 2, status: 'noshow' }), b({ seat: null, status: 'cancelled' }), b({ day: '2027-03-09' })], '2027-02-24', day);
  assert.deepEqual([r.guests, r.missed, r.finished, r.fils], [2, 1, 2, 1500]);
  const week = site.items.reduce((n, i) => n + i.weekdays.length * i.times.length * i.places, 0);
  assert.equal(r.places, week, 'seven days hold every weekday once');
  for (const bars of [r.items, r.weekdays, r.times]) {
    assert.equal(bars.reduce((n, x) => n + x.guests, 0), 2);
    assert.equal(bars.reduce((n, x) => n + x.places, 0), week);
  }
  assert.deepEqual([percent(1, 3), percent(1, 0)], [33, 0]);
});
test('the file is safe to open in a spreadsheet', () => {
  const t = csv([b({ name: '=HYPERLINK("x")', note: 'a, "b"' }), b({ name: 'رنا' })]);
  assert.ok(t.startsWith('﻿code,'));
  assert.ok(t.includes('"\'=HYPERLINK(""x"")"') && t.includes('"a, ""b"""') && t.includes("'+962790000001") && t.includes(',1.500,'));
  assert.equal(t.trimEnd().split('\r\n').length, 3);
});
for (const [name, make] of stores) {
  test(`${name}: the report compares with the period before and skips today`, async () => {
    const store = make();
    const staff = await desk(store);
    const rows = exampleBookings(NOW);
    for (const r of rows) await store.insert('bookings', { ...r } as unknown as Row);
    const past = (from: number, to: number) => rows.filter((r) => r.day >= addDays('2027-03-03', from) && r.day <= addDays('2027-03-03', to)).length;
    const week = (await staff('GET', '/staff/report?days=7')).body;
    assert.deepEqual([week.now.guests, week.before.guests, week.to], [past(-7, -1), past(-14, -8), '2027-03-02']);
    assert.equal((await staff('GET', '/staff/report?days=28')).body.before, null, 'nothing to compare with');
    assert.equal((await staff('GET', '/staff/report?days=9999')).code, 'day');
    const file = (await staff('GET', '/staff/report/file?days=7')).body;
    assert.equal(file.text.trimEnd().split('\r\n').length, past(-7, -1) + 1);
  });
}
