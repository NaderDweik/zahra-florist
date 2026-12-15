import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hoursUntil } from '../api/src/rules';
import { bookingKey, same } from '../api/src/sign';
import { bookings } from '../api/src/store';
import { fromLink, linkFor, mine, remember } from '../src/features/manage-booking/mine';
import { client, memoryStorage, stores } from './support/stores';
import { firstTime, guest } from './support/guest';

test('keys belong to one code and one secret', async () => {
  const k = await bookingKey('s', 'A-1');
  assert.notEqual(k, await bookingKey('s', 'A-2'));
  assert.notEqual(k, await bookingKey('t', 'A-1'));
  assert.ok(same(k, k) && !same('', k) && !same(k.slice(1), k) && !same(`${k}x`, k));
});
test('private links survive the trip and bad ones are ignored', () => {
  const m = { code: 'AB-234567', key: 'a_b-c12345678' };
  assert.deepEqual(fromLink(new URL(linkFor(m, 'https://x.example/repo/ar/?a=1#/sessions')).search), m);
  for (const s of ['', '?booking=', '?booking=AB', '?booking=<b>.aaaaaaaaaaaa']) assert.equal(fromLink(s), null);
  const st = memoryStorage();
  remember(m, st); remember(m, st);
  assert.deepEqual(mine(st), [m]);
});
for (const [name, make] of stores) {
  test(`${name}: only the right code and number, or the signed key, open a booking`, async () => {
    const call = client(make());
    const made = await call('POST', '/bookings', guest(1));
    const { code } = made.body.booking;
    const { key } = made.body;
    assert.equal((await call('POST', '/bookings/find', { code: code.toLowerCase(), phone: '+962 79 0000 001' })).body.key, key);
    assert.equal((await call('POST', '/bookings/find', { code, phone: '0790000002' })).code, 'nomatch');
    assert.equal((await call('POST', '/bookings/open', { code, key })).body.canChange, true);
    assert.equal((await call('POST', '/bookings/open', { code, key: `${key.slice(0, -1)}!` })).code, 'link');
    for (let i = 0; i < 12; i++) await call('POST', '/bookings/find', { code, phone: '0790000002' });
    assert.equal((await call('POST', '/bookings/find', { code, phone: '0790000001' })).code, 'slow');
  });
  test(`${name}: cancelling frees the place and cannot be done twice`, async () => {
    const { item } = firstTime();
    const call = client(make());
    const all = [];
    for (let i = 1; i <= item.places; i++) all.push((await call('POST', '/bookings', guest(i), '', `c${i}`)).body);
    assert.equal((await call('POST', '/bookings', guest(99), '', 'z')).code, 'full');
    const { key, booking: { code } } = all[0];
    assert.equal((await call('POST', '/bookings/cancel', { code, key })).body.booking.status, 'cancelled');
    assert.equal((await call('POST', '/bookings/cancel', { code, key })).code, 'late');
    assert.equal((await call('POST', '/bookings', guest(99), '', 'z')).status, 201);
  });
  test(`${name}: moving takes a free place and never a taken one`, async () => {
    const { item } = firstTime();
    const to = firstTime(1);
    const call = client(make());
    for (let i = 1; i < item.places; i++) await call('POST', '/bookings', guest(i, 1), '', `c${i}`);
    const two = await Promise.all([51, 52].map(async (i) => (await call('POST', '/bookings', guest(i), '', `d${i}`)).body));
    const moved = await Promise.all(two.map(({ key, booking }) => call('POST', '/bookings/move', { code: booking.code, key, day: to.day, time: to.time })));
    assert.deepEqual(moved.map((r) => r.code ?? 'ok').sort(), ['full', 'ok']);
    assert.equal((await bookings(call.ctx.store, { day: to.day, time: to.time })).length, item.places);
    assert.equal((await call('POST', '/bookings/move', { code: two[0].booking.code, key: two[0].key, day: to.day, time: '03:17' })).code, 'closed');
  });
  test(`${name}: moving onto a time the same phone already holds is refused`, async () => {
    const to = firstTime(1);
    const call = client(make());
    const a = (await call('POST', '/bookings', guest(1))).body;
    await call('POST', '/bookings', guest(1, 1));
    assert.equal((await call('POST', '/bookings/move', { code: a.booking.code, key: a.key, day: to.day, time: to.time })).code, 'twice');
    assert.equal((await bookings(call.ctx.store, { code: a.booking.code }))[0].time, firstTime().time);
  });
  test(`${name}: changes close shortly before the start`, async () => {
    const { day, time } = firstTime();
    const call = client(make());
    const { key, booking: { code } } = (await call('POST', '/bookings', guest(1))).body;
    const late = new Date(Date.parse(`${day}T${time}:00+03:00`) - 2.9 * 3600e3);
    assert.ok(hoursUntil(day, time, late) < 3);
    assert.equal((await client(call.ctx.store, late)('POST', '/bookings/cancel', { code, key })).code, 'late');
  });
}
