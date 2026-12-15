import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardFrom } from '../api/src/routes/cards';
import type { Booking } from '../api/src/store';
import { stores } from './support/stores';
import { guest } from './support/guest';
import { desk } from './support/staff';

const b = (over: Partial<Booking>): Booking => ({ code: 'c', item: 'a', day: '2027-02-01', time: '10:00', seat: 1, status: 'done', name: 'N', phone: '+962790000001', lang: 'en', fils: 1000, note: '', created: '1', ...over });
test('a card counts only real visits', () => {
  const c = cardFrom([b({}), b({ day: '2027-02-09', item: 'z' }), b({ day: '2027-02-20', item: 'z', name: 'New name', created: '2' }), b({ status: 'noshow' }), b({ status: 'cancelled', seat: null }), b({ day: '2027-03-09', status: 'booked' })], '2027-03-03');
  assert.deepEqual(c, { phone: '+962790000001', name: 'New name', visits: 3, missed: 1, cancelled: 1, fils: 3000, favourite: 'z', last: '2027-02-20', next: '2027-03-09' });
});
for (const [name, make] of stores) {
  test(`${name}: guests are found by name or number, and notes are kept with their author`, async () => {
    const staff = await desk(make());
    await staff.guest('POST', '/bookings', { ...guest(1), name: 'أحمد مصطفى' });
    await staff.guest('POST', '/bookings', { ...guest(2), name: 'Rana' });
    const find = async (q: string) => (await staff('GET', `/staff/guests?q=${encodeURIComponent(q)}`)).body.guests.map((g: { phone: string }) => g.phone);
    assert.deepEqual(await find('احمد'), ['+962790000001'], 'spelling without the hamza');
    assert.deepEqual(await find('rAn'), ['+962790000002']);
    assert.deepEqual(await find('0790000002'), ['+962790000002']);
    assert.deepEqual(await find('٠٧٩٠٠٠٠٠٠٢'), ['+962790000002'], 'Arabic digits');
    assert.equal((await find('')).length, 2);
    assert.deepEqual(await find('zzz'), []);
    for (const note of ['first', ' prefers\nmornings ']) assert.equal((await staff('POST', '/staff/guest/note', { phone: '+962790000001', note })).status, 200);
    const card = (await staff('GET', '/staff/guest?phone=%2B962790000001')).body;
    assert.deepEqual([card.note, card.by, card.bookings.length], ['prefers mornings', 'Sara', 1]);
    assert.equal((await staff('POST', '/staff/guest/note', { phone: '0790000009', note: 'x' })).code, 'gone');
    assert.equal((await staff('GET', '/staff/guest?phone=1')).code, 'gone');
  });
}
