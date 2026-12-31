import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../api/src/index';
import { addDays, hoursUntil, isOffered, localNow, openDays, weekday } from '../api/src/rules';
import { site } from '../api/src/site';
import { tables, type Row, type TableName } from '../api/src/store';
import { deviceStore } from '../src/features/api-client/device-store';
import { exampleBookings } from '../src/features/api-client/examples';
import { client, memoryStorage, NOW, sqlite, stores } from './support/stores';

const item = site.items[0];
const day = Array.from({ length: 14 }, (_, i) => addDays('2027-03-04', i)).find((d) => item.weekdays.includes(weekday(d)))!;
const row = (over: Row = {}): Row => ({ code: 'A', item: item.id, day, time: item.times[0], seat: 1, status: 'booked', name: 'N', phone: '+962790000000', lang: 'en', fils: 0, note: '', created: 'x', ...over });

test('what is offered makes sense', () => {
  assert.equal(new Set(site.items.map((i) => i.id)).size, site.items.length);
  for (const i of site.items) {
    assert.ok(i.places > 0 && i.minutes > 0 && Number.isInteger(i.fils) && i.weekdays.length && i.times.length);
    assert.ok(i.times.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)));
    assert.ok(/[؀-ۿ]/.test(i.name.ar) && /[؀-ۿ]/.test(i.about.ar));
  }
});
test('days follow Amman time, also around midnight and month ends', () => {
  assert.deepEqual(localNow(new Date('2027-02-28T21:30:00Z')), { day: '2027-03-01', time: '00:30' });
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(hoursUntil('2027-03-03', '12:00', NOW), 2);
});
test('past, closing and unknown times are not offered', () => {
  assert.ok(isOffered(item, day, item.times[0], NOW));
  assert.ok(!isOffered(item, day, '03:17', NOW));
  assert.ok(!isOffered(item, addDays(day, -7 * 2), item.times[0], NOW));
  assert.ok(!isOffered(item, addDays(day, 7 * 3), item.times[0], NOW));
  assert.ok(!isOffered(item, day, item.times[0], new Date(Date.parse(`${day}T${item.times[0]}:00+03:00`) - 30 * 60e3)));
});
test('days that do not exist are never offered', () => {
  const now = new Date('2027-02-27T09:00:00Z');
  for (const i of site.items) for (const t of i.times) for (const ghost of ['2027-02-29', '2027-02-30', '2027-02-31', '2027-2-28', 'tomorrow']) assert.ok(!isOffered(i, ghost, t, now), ghost);
});
test('a cancelled booking gives its place back', () => {
  const left = (seat: number | null) => openDays(item, [{ item: item.id, day, time: item.times[0], seat }], NOW).find((d) => d.day === day)!.times[0].left;
  assert.equal(left(1), item.places - 1);
  assert.equal(left(null), item.places);
});
for (const [name, make] of stores) {
  test(`${name}: a place can be held once`, async () => {
    const s = make();
    const got = await Promise.all(['A', 'B', 'C'].map((code) => s.insert('bookings', row({ code }))));
    assert.equal(got.filter(Boolean).length, 1);
    assert.ok(await s.insert('bookings', row({ code: 'D', seat: null, status: 'cancelled' })));
    assert.ok(await s.insert('bookings', row({ code: 'E', seat: null, status: 'cancelled' })));
    assert.ok(await s.insert('bookings', row({ code: 'F', seat: 2 })));
    assert.equal(await s.update('bookings', { code: 'F' }, { seat: 1 }), 0, 'taken');
    assert.equal(await s.update('bookings', { code: 'F', status: 'done' }, { seat: 3 }), 0, 'no match');
    assert.equal(await s.update('bookings', { code: 'F' }, { seat: 3 }), 1);
    assert.equal((await s.list('bookings', { seat: null })).length, 2);
    assert.equal((await s.list('bookings', { day: [addDays(day, 1), addDays(day, 2)] })).length, 0);
  });
  test(`${name}: free places are counted from the bookings`, async () => {
    const s = make();
    await s.insert('bookings', row());
    const call = client(s);
    const r = await call('GET', `/sessions/free?item=${item.id}`);
    assert.equal(r.status, 200);
    assert.equal(r.body.days.length, 14);
    assert.equal(r.body.days.find((d: { day: string }) => d.day === day).times[0].left, item.places - 1);
    assert.equal((await call('GET', '/sessions/free?item=nope')).code, 'item');
    assert.equal((await call('GET', '/nothing')).status, 404);
    assert.equal((await call('POST', '/sessions')).status, 405);
  });
}
test('the tables in SQL have exactly the columns the code knows', async () => {
  const db = sqlite();
  for (const [name, t] of Object.entries(tables)) {
    const { results } = await db.prepare(`SELECT name FROM pragma_table_info('${name}')`).all();
    assert.deepEqual(results.map((r) => r.name).sort(), [...t.columns].sort(), name as TableName);
  }
});
test('examples are steady, fit the places and never hide what the visitor saved', async () => {
  const rows = exampleBookings(NOW);
  assert.deepEqual(rows, exampleBookings(new Date(NOW)));
  assert.equal(new Set(rows.map((b) => b.code)).size, rows.length);
  assert.ok(rows.every((b) => b.seat! <= site.items.find((i) => i.id === b.item)!.places));
  const storage = memoryStorage();
  const s = deviceStore(storage, 't.', (t) => (t === 'bookings' ? (rows as unknown as Row[]) : []));
  const one = rows.find((b) => b.status === 'booked')!;
  await s.update('bookings', { code: one.code }, { status: 'cancelled', seat: null });
  assert.equal((await s.list('bookings', { code: one.code }))[0].status, 'cancelled');
  assert.equal((await s.list('bookings')).length, rows.length);
  assert.equal(JSON.parse(storage.getItem('t.bookings')!).length, 1, 'only the change is saved');
  storage.setItem('t.bookings', '[null, 3, {"code":null}]');
  assert.equal((await s.list('bookings')).length, rows.length);
});
test('the worker answers only to known sites and hides its errors', async () => {
  const env = { DB: sqlite(), SECRET: 's', ORIGINS: 'https://a.example, https://b.example' };
  const get = (path: string, init?: RequestInit, e: object = env) => worker.fetch(new Request(`https://api.example${path}`, init), e as typeof env);
  const r = await get('/sessions', { headers: { origin: 'https://b.example' } });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://b.example');
  assert.equal((await get('/sessions', { headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin'), null);
  assert.equal((await get('/sessions', { method: 'POST', body: '{' })).status, 400);
  assert.equal((await get('/sessions', { method: 'POST', body: '[]' })).status, 400);
  assert.equal((await get('/sessions', { method: 'POST', body: 'x'.repeat(10_001) })).status, 413);
  assert.equal((await get('/sessions', {}, { ...env, SECRET: '' })).status, 503);
  const quiet = console.error; console.error = () => {};
  const bad = await get(`/sessions/free?item=${item.id}`, {}, { ...env, DB: { prepare() { throw new Error('secret detail'); } } });
  console.error = quiet;
  assert.equal(bad.status, 500);
  assert.ok(!(await bad.text()).includes('secret detail'));
});
