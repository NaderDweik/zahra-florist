import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codeOf, lineOf, newCode, phoneOf } from '../api/src/input';
import { site } from '../api/src/site';
import { bookings } from '../api/src/store';
import { client, NOW, stores } from './support/stores';
import { firstTime, guest } from './support/guest';

test('phone numbers are read the way people type them', () => {
  for (const s of ['0791234567', '079 123 4567', '+962 79 123 4567', '00962791234567', '٠٧٩١٢٣٤٥٦٧', '⁦0791234567⁩']) assert.equal(phoneOf(s), '+962791234567', s);
  assert.equal(phoneOf('+44 20 7946 0958'), '+442079460958');
  for (const s of ['', '12345', '0691234567', '+96265001234', 'call me', '+962791234567890']) assert.equal(phoneOf(s), '', s);
});
test('text is kept to one clean line', () => {
  assert.equal(lineOf('  a\n\tb ‮ c ', 60), 'a b c');
  assert.equal(lineOf('x'.repeat(99), 10).length, 10);
  assert.match(newCode(), new RegExp(`^${site.code}-[2-9A-Z]{6}$`));
  assert.equal(codeOf(' ab-٢x '), 'AB-2X');
});
for (const [name, make] of stores) {
  const { item, day, time } = firstTime();
  test(`${name}: a booking gets a code and the price comes from the server`, async () => {
    const call = client(make());
    const r = await call('POST', '/bookings', { ...guest(1), fils: 1, status: 'done', seat: 99 });
    assert.equal(r.status, 201);
    assert.equal(r.body.booking.fils, item.fils);
    assert.equal(r.body.booking.phone, undefined, 'the phone number is not sent back');
    const [b] = await bookings(call.ctx.store);
    assert.deepEqual([b.seat, b.status, b.phone], [1, 'booked', '+962790000001']);
  });
  test(`${name}: a rush never gives out more places than there are`, async () => {
    const call = client(make());
    const all = await Promise.all(Array.from({ length: item.places + 5 }, (_, i) => call('POST', '/bookings', guest(i + 1), '', `c${i}`)));
    assert.equal(all.filter((r) => r.status === 201).length, item.places);
    assert.ok(all.filter((r) => r.status !== 201).every((r) => r.code === 'full'));
    assert.equal(new Set((await bookings(call.ctx.store, { day, time })).map((b) => b.seat)).size, item.places);
  });
  test(`${name}: one phone pressing twice at the same moment keeps one place`, async () => {
    const call = client(make());
    const both = await Promise.all([call('POST', '/bookings', guest(1), '', 'a'), call('POST', '/bookings', guest(1), '', 'b')]);
    assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
    assert.equal(both.find((r) => r.status === 409)!.code, 'twice');
    assert.equal((await bookings(call.ctx.store, { day, time })).filter((b) => b.seat !== null).length, 1);
  });
  test(`${name}: wrong details are refused and nothing is saved`, async () => {
    const call = client(make());
    for (const [bad, code] of [[{ name: ' ' }, 'name'], [{ phone: '123' }, 'phone'], [{ item: 'x' }, 'item'], [{ time: '03:17' }, 'closed'], [{ day: '2020-01-01' }, 'closed'], [{ name: { a: 1 } }, 'name']] as const) {
      assert.equal((await call('POST', '/bookings', { ...guest(1), ...bad })).code, code);
    }
    assert.equal((await bookings(call.ctx.store)).length, 0);
  });
  test(`${name}: one place per phone and time, and a limit per visitor`, async () => {
    const call = client(make());
    assert.equal((await call('POST', '/bookings', guest(1))).status, 201);
    if (item.places > 1) assert.equal((await call('POST', '/bookings', guest(1))).code, 'twice');
    let last = '';
    for (let i = 0; i < 12; i++) last = (await call('POST', '/bookings', guest(1))).code ?? '';
    assert.equal(last, 'slow');
    const later = client(call.ctx.store, new Date(NOW.getTime() + 61 * 60e3));
    assert.notEqual((await later('POST', '/bookings', guest(1))).code, 'slow');
  });
}
