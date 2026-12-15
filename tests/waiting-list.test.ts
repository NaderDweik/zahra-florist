import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bookings } from '../api/src/store';
import { NOW, stores } from './support/stores';
import { firstTime, guest } from './support/guest';
import { desk } from './support/staff';

for (const [name, make] of stores) {
  const { item, day, time } = firstTime();
  const full = async () => {
    const staff = await desk(make());
    const booked = [];
    for (let i = 1; i <= item.places; i++) booked.push((await staff.guest('POST', '/bookings', guest(i), '', `c${i}`)).body);
    const wait = (i: number) => {
      staff.ctx.now = new Date(NOW.getTime() + i * 1000); // each person joins a little later
      return staff.guest('POST', '/waiting', guest(i), '', `w${i}`);
    };
    return { staff, booked, wait };
  };
  test(`${name}: the first in line gets the place, with the same code`, async () => {
    const { staff, booked, wait } = await full();
    const a = (await wait(71)).body;
    const b = (await wait(72)).body;
    assert.deepEqual([a.place, b.place], [1, 2]);
    assert.equal((await wait(71)).code, 'twice');
    assert.equal((await staff('GET', '/staff/waiting')).body.waiting.length, 2);
    await staff.guest('POST', '/bookings/cancel', { code: booked[0].booking.code, key: booked[0].key });
    assert.equal((await staff.guest('POST', '/bookings/open', { code: a.code, key: a.key })).body.booking.status, 'booked');
    assert.equal((await staff.guest('POST', '/bookings/find', { code: b.code, phone: '0790000072' })).body.waiting, true);
    assert.deepEqual((await staff('GET', '/staff/waiting')).body.waiting.map((w: { code: string }) => w.code), [b.code]);
  });
  test(`${name}: several cancellations at once never place one person twice`, async () => {
    const { staff, booked, wait } = await full();
    for (const i of [71, 72, 73]) await wait(i);
    await Promise.all(booked.map((x) => staff.guest('POST', '/bookings/cancel', { code: x.booking.code, key: x.key })));
    const held = (await bookings(staff.ctx.store, { day, time })).filter((b) => b.seat !== null);
    assert.equal(held.length, Math.min(3, item.places));
    assert.equal(new Set(held.map((b) => b.phone)).size, held.length);
  });
  test(`${name}: moving away and cancelling at the desk open the place too`, async () => {
    const { staff, booked, wait } = await full();
    await wait(71); await wait(72);
    const to = firstTime(1);
    assert.equal((await staff.guest('POST', '/bookings/move', { code: booked[0].booking.code, key: booked[0].key, day: to.day, time: to.time })).status, 200);
    await staff('POST', '/staff/status', { code: booked[1].booking.code, from: 'booked', to: 'cancelled' });
    assert.equal((await staff('GET', '/staff/waiting')).body.waiting.length, 0);
  });
  test(`${name}: pressing join twice at the same moment puts the guest in line once`, async () => {
    const { staff } = await full();
    const both = await Promise.all(['a', 'b'].map((c) => staff.guest('POST', '/waiting', guest(71), '', c)));
    assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
    assert.equal((await staff('GET', '/staff/waiting')).body.waiting.length, 1);
    const w = both.find((r) => r.status === 201)!.body;
    await staff.guest('POST', '/waiting/leave', { code: w.code, key: w.key });
    assert.equal((await staff.guest('POST', '/waiting', guest(71), '', 'c')).status, 201, 'after leaving, the same person can join again');
  });
  test(`${name}: no waiting while there is room, and leaving the line works`, async () => {
    const { staff, booked, wait } = await full();
    const w = (await wait(71)).body;
    assert.equal((await staff.guest('POST', '/waiting/leave', { code: w.code, key: 'x' })).code, 'link');
    assert.equal((await staff.guest('POST', '/waiting/leave', { code: w.code, key: w.key })).status, 200);
    await staff.guest('POST', '/bookings/cancel', { code: booked[0].booking.code, key: booked[0].key });
    assert.equal((await wait(73)).code, 'open');
  });
}
