import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../api/src/index';
import { dueKind, prepareReminders, unsent, write } from '../api/src/messages';
import { sqlStore } from '../api/src/sql-store';
import type { Booking } from '../api/src/store';
import { sqlite, stores } from './support/stores';
import { firstTime, guest } from './support/guest';
import { desk } from './support/staff';

const { item, day, time } = firstTime();
const start = Date.parse(`${day}T${time}:00+03:00`);
const before = (h: number) => new Date(start - h * 3600e3);
const b: Booking = { code: 'AB-222222', item: item.id, day, time, seat: 1, status: 'booked', name: 'رنا', phone: '+962790000001', lang: 'ar', fils: 0, note: '', created: '' };

test('reminders are due a day before and three hours before, never after the start', () => {
  assert.deepEqual([25, 24, 3.1, 3, 0.1, 0, -1].map((h) => dueKind(b, before(h))), [null, 'tomorrow', 'tomorrow', 'soon', 'soon', null, null]);
  assert.equal(dueKind({ ...b, status: 'cancelled' }, before(5)), null);
});
test('messages carry the session, the time and the code in the guest’s language', () => {
  for (const lang of ['en', 'ar'] as const) for (const kind of ['placed', 'tomorrow', 'soon'] as const) {
    const t = write(kind, { ...b, lang }, before(50));
    for (const part of [item.name[lang], time, b.code, b.name]) assert.ok(t.includes(part), `${lang} ${kind} ${part}`);
  }
});
for (const [name, make] of stores) {
  test(`${name}: each reminder is prepared once and leaves the list when sent or cancelled`, async () => {
    const staff = await desk(make());
    const made = [];
    for (const i of [1, 2]) made.push((await staff.guest('POST', '/bookings', guest(i))).body);
    const late = await desk(staff.ctx.store, before(20));
    assert.deepEqual(await Promise.all([prepareReminders(late.ctx), prepareReminders(late.ctx)]).then((n) => n[0] + n[1]), 2, 'two runs together still write two');
    assert.equal((await late('POST', '/staff/messages/prepare')).body.added, 0);
    const key = { code: made[0].booking.code, kind: 'tomorrow', day, time };
    assert.equal((await late('POST', '/staff/messages/sent', key)).status, 200);
    assert.equal((await late('POST', '/staff/messages/sent', key)).code, 'changed');
    assert.equal((await unsent(late.ctx)).length, 1);
    await late.guest('POST', '/bookings/cancel', { code: made[1].booking.code, key: made[1].key });
    assert.equal((await unsent(late.ctx)).length, 0);
  });
  test(`${name}: someone who gets a place from the waiting list is told`, async () => {
    const staff = await desk(make());
    let last = { key: '', booking: { code: '' } };
    for (let i = 1; i <= item.places; i++) last = (await staff.guest('POST', '/bookings', guest(i), '', `c${i}`)).body;
    const w = (await staff.guest('POST', '/waiting', guest(70), '', 'w')).body;
    await staff.guest('POST', '/bookings/cancel', { code: last.booking.code, key: last.key });
    const [m] = (await staff('GET', '/staff/messages')).body.messages;
    assert.deepEqual([m.kind, m.booking], ['placed', w.code]);
  });
}
test('the worker prepares reminders and clears old attempts on its timer', async () => {
  const DB = sqlite();
  const store = sqlStore(DB);
  const soon = new Date(Date.now() + 3 * 3600e3 + 20 * 3600e3).toISOString();
  await store.insert('bookings', { ...b, day: soon.slice(0, 10), time: soon.slice(11, 16) });
  await store.insert('attempts', { bucket: 'old', n: 1, at: '2020-01-01T00:00:00.000Z' });
  await store.insert('attempts', { bucket: 'new', n: 1, at: new Date().toISOString() });
  await worker.scheduled({}, { DB, SECRET: 's' });
  assert.equal((await store.list('outbox')).length, 1);
  assert.deepEqual((await store.list('attempts')).map((r) => r.bucket), ['new']);
  const old = { kind: 'soon', phone: '+962790000001', lang: 'en', body: 'x', created: 'x', sent: '' };
  await store.insert('outbox', { ...old, booking: 'OLD', day: '2020-01-01', time: '10:00' });
  await worker.scheduled({}, { DB, SECRET: 's' });
  assert.deepEqual((await store.list('outbox')).map((r) => r.booking).sort(), [b.code].sort(), 'old messages with names and numbers are cleared');
});
