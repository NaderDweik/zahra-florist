import assert from 'node:assert/strict';
import { test } from 'node:test';
import { steps } from '../api/src/routes/board';
import { stores } from './support/stores';
import { firstTime, guest } from './support/guest';
import { amman, desk } from './support/staff';

test('every step leads to a known state', () => {
  for (const to of Object.values(steps).flat()) assert.ok(steps[to]);
});
for (const [name, make] of stores) {
  test(`${name}: the board shows the day in order and follows each guest`, async () => {
    const store = make();
    const before = await desk(store);
    const { day, time } = firstTime();
    const staff = await desk(store, amman(day, time));
    const { code } = (await before.guest('POST', '/bookings', guest(1))).body.booking;
    await before.guest('POST', '/bookings', guest(2));
    for (const to of ['arrived', 'noshow']) assert.equal((await before('POST', '/staff/status', { code, from: 'booked', to })).code, 'early');
    const morning = await desk(store, amman(day, '00:05'));
    assert.equal((await morning('POST', '/staff/status', { code, from: 'booked', to: 'noshow' })).code, 'early', 'not missed before it starts');
    const list = (await staff('GET', `/staff/day?day=${day}`)).body.bookings;
    assert.deepEqual(list.map((b: { seat: number }) => b.seat), [1, 2]);
    assert.equal(list[0].phone, '+962790000001');
    assert.equal((await staff('POST', '/staff/status', { code, from: 'booked', to: 'arrived' })).body.booking.status, 'arrived');
    assert.equal((await staff('POST', '/staff/status', { code, from: 'booked', to: 'noshow' })).code, 'changed', 'a colleague was faster');
    assert.equal((await staff('POST', '/staff/status', { code, from: 'arrived', to: 'cancelled' })).code, 'step');
    assert.equal((await staff('POST', '/staff/status', { code, from: 'toString', to: 'booked' })).code, 'step');
    assert.equal((await staff('POST', '/staff/status', { code: 'XX-1', from: 'booked', to: 'arrived' })).code, 'gone');
    assert.equal((await staff('GET', '/staff/day?day=tomorrow')).code, 'day');
    assert.equal((await staff('GET', '/staff/day?day=2027-02-31')).code, 'day');
  });
  test(`${name}: cancelling at the desk frees the place`, async () => {
    const staff = await desk(make());
    const { item } = firstTime();
    let code = '';
    for (let i = 1; i <= item.places; i++) code = (await staff.guest('POST', '/bookings', guest(i), '', `c${i}`)).body.booking.code;
    await staff('POST', '/staff/status', { code, from: 'booked', to: 'cancelled' });
    assert.equal((await staff.guest('POST', '/bookings', guest(50), '', 'z')).status, 201);
  });
}
