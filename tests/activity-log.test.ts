import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routes } from '../api/src/app';
import worker from '../api/src/index';
import { sqlStore } from '../api/src/sql-store';
import { ar, en } from '../src/features/activity-log/strings';
import { sentence } from '../src/features/activity-log/sentence';
import { sqlite, stores } from './support/stores';
import { firstTime, guest } from './support/guest';
import { amman, desk } from './support/staff';

test('every staff change has its own sentence in both languages', () => {
  for (const r of routes.filter((x) => x.staff && x.method === 'POST')) {
    const a = { what: r.path.replace('/staff/', ''), about: 'AB-1', detail: 'booked>arrived' };
    for (const s of [en, ar]) {
      const t = sentence(a, s);
      assert.ok(!t.includes('{') && !t.includes('undefined'), t);
      assert.notEqual(t, sentence({ ...a, what: 'zzz' }, s).replace('zzz', a.what), `no sentence for ${r.path}`);
    }
  }
});
for (const [name, make] of stores) {
  test(`${name}: changes are recorded with their author, refused ones and private words are not`, async () => {
    const store = make();
    const { day, time } = firstTime();
    const before = await desk(store);
    const sara = await desk(store, amman(day, time));
    const omar = await desk(store, new Date(sara.ctx.now.getTime() + 60e3), 'Omar');
    const { code } = (await before.guest('POST', '/bookings', guest(1))).body.booking;
    await sara('POST', '/staff/status', { code, from: 'booked', to: 'arrived' });
    await sara('POST', '/staff/status', { code, from: 'booked', to: 'arrived' });
    await omar('POST', '/staff/guest/note', { phone: '0790000001', note: 'very private words' });
    await omar('GET', '/staff/day');
    const { activity } = (await omar('GET', '/staff/activity')).body;
    assert.deepEqual(activity.map((a: { who: string; what: string }) => [a.who, a.what]), [['Omar', 'guest/note'], ['Sara', 'status']]);
    assert.deepEqual([activity[1].about, activity[1].detail], [code, 'booked>arrived']);
    assert.ok(!JSON.stringify(activity).includes('private'));
  });
}
test('the worker timer clears entries that are past the time the log shows', async () => {
  const DB = sqlite();
  const store = sqlStore(DB);
  const row = { who: 'Sara', what: 'status', about: 'AB-1', detail: '' };
  await store.insert('activity', { ...row, id: 'old', day: '2020-01-01', at: '2020-01-01T09:00:00.000Z' });
  await store.insert('activity', { ...row, id: 'new', day: new Date().toISOString().slice(0, 10), at: new Date().toISOString() });
  await worker.scheduled({}, { DB, SECRET: 's' });
  assert.deepEqual((await store.list('activity')).map((r) => r.id), ['new']);
});
