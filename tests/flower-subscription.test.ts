import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  deliveryDays, isDelivery, pause, readSubscription, receivedIn, recent, resume, seasonFor, stateOf, startSubscription,
  toggleReceived, toggleSkip, upcoming, type Subscription,
} from '../src/features/flower-subscription/logic';

const now = new Date(2026, 11, 15, 10, 0); // 15 December 2026, morning, local time
// A plan as the setup would make it, but with any start date, for schedules that begin in the past.
const plan = (start: string, every: 7 | 14 = 7): Subscription => ({ every, start, stems: { rose: 3, peony: 2 }, wrap: 'kraft', skips: [], pauseUntil: null, received: [] });
const weekly = (start = '2026-12-20'): Subscription => {
  const r = startSubscription({ every: 7, start, bouquet: { stems: { rose: 3, peony: 2 }, wrap: 'kraft', note: '' } }, now);
  if (!r.ok) throw new Error(r.why);
  return r.value;
};

test('a weekly plan delivers on the same weekday, a fortnightly one every two weeks', () => {
  assert.deepEqual(deliveryDays(weekly()).slice(0, 3), ['2026-12-20', '2026-12-27', '2027-01-03']);
  const fort = plan('2026-12-20', 14);
  assert.deepEqual(deliveryDays(fort).slice(0, 3), ['2026-12-20', '2027-01-03', '2027-01-17']);
});

test('the schedule crosses the year end and the leap day in local time', () => {
  const sub = plan('2028-02-24');
  assert.deepEqual(deliveryDays(sub).slice(0, 3), ['2028-02-24', '2028-03-02', '2028-03-09']);
  assert.equal(isDelivery(sub, '2028-02-25'), false);
});

test('the next deliveries start today when today is a delivery, and recent ones are the past', () => {
  assert.deepEqual(upcoming(plan('2026-12-15'), now, 2), ['2026-12-15', '2026-12-22']);
  assert.deepEqual(recent(plan('2026-12-01'), now, 2), ['2026-12-01', '2026-12-08']);
  assert.deepEqual(recent(plan('2026-12-20'), now, 2), [], 'nothing before the first delivery');
});

test('a start date must be a real day, from tomorrow and within 90 days', () => {
  const bouquet = { stems: { rose: 3 }, wrap: 'kraft', note: '' };
  const why = (start: string) => { const r = startSubscription({ every: 7, start, bouquet }, now); return r.ok ? 'ok' : r.why; };
  assert.equal(why('2026-12-15'), 'early', 'today is too soon');
  assert.equal(why('2026-12-16'), 'ok');
  assert.equal(why('2027-03-15'), 'ok', 'exactly 90 days ahead');
  assert.equal(why('2027-03-16'), 'late');
  assert.equal(why('2026-02-30'), 'date');
  assert.equal(why('16/12/2026'), 'date');
  const few = startSubscription({ every: 7, start: '2026-12-20', bouquet: { stems: { rose: 2 }, wrap: 'kraft', note: '' } }, now);
  assert.equal(few.ok, false);
});

test('skips work on future deliveries only, and can be taken back', () => {
  const sub = weekly();
  const skipped = toggleSkip(sub, '2026-12-27', now);
  assert.deepEqual(skipped?.skips, ['2026-12-27']);
  assert.equal(stateOf(skipped!, '2026-12-27', now), 'skipped');
  assert.deepEqual(toggleSkip(skipped!, '2026-12-27', now)?.skips, []);
  assert.equal(toggleSkip(sub, '2026-12-13', now), null, 'a past delivery cannot be skipped');
  assert.equal(toggleSkip(sub, '2026-12-21', now), null, 'a day that is not a delivery cannot be skipped');
});

test('a pause runs up to 84 days and covers the deliveries before it', () => {
  const sub = weekly();
  const paused = pause(sub, '2027-01-10', now);
  assert.equal(paused.ok, true);
  const p = (paused as { value: Subscription }).value;
  assert.equal(stateOf(p, '2026-12-27', now), 'paused');
  assert.equal(stateOf(p, '2027-01-10', now), 'due');
  assert.equal(toggleSkip(p, '2026-12-27', now), null, 'a paused delivery cannot also be skipped');
  assert.equal(pause(sub, '2026-12-15', now).ok, false, 'a pause must end after today');
  assert.equal(pause(sub, '2027-03-10', now).ok, false, 'a pause longer than twelve weeks is refused');
  assert.equal(resume(p).pauseUntil, null);
});

test('only past deliveries that were not skipped or paused can be marked received', () => {
  const sub = plan('2026-12-01');
  const got = toggleReceived(sub, '2026-12-08', now);
  assert.deepEqual(got?.received, ['2026-12-08']);
  assert.equal(toggleReceived(sub, '2026-12-22', now), null, 'a future delivery cannot be marked');
  assert.equal(toggleReceived(toggleSkip(sub, '2026-12-22', now)!, '2026-12-22', now), null);
  assert.equal(receivedIn(got!, 2026), 1);
  assert.equal(receivedIn(got!, 2027), 0);
  assert.equal(stateOf(got!, '2026-12-08', now), 'received');
});

test('the season note names what is in bloom in the delivery month, and what is not', () => {
  const sub = weekly();
  const dec = seasonFor(sub, '2026-12-20', 'en');
  assert.ok(dec.inSeason.includes('Garden rose'));
  assert.deepEqual(dec.outOfSeason, ['Peony']);
  const apr = seasonFor(sub, '2027-04-10', 'en');
  assert.deepEqual(apr.outOfSeason, []);
});

test('a broken or stale saved subscription is read as none, or with its bad parts dropped', () => {
  assert.equal(readSubscription(null), null);
  assert.equal(readSubscription('{"every":3,"start":"2026-12-20","stems":{"rose":3}}'), null);
  assert.equal(readSubscription('{"every":7,"start":"nope","stems":{"rose":3}}'), null);
  assert.equal(readSubscription('{"every":7,"start":"2026-12-20","stems":{"rose":1}}'), null, 'below the minimum');
  const v = readSubscription('{"every":7,"start":"2026-12-20","stems":{"rose":3,"cactus":2},"wrap":"neon",'
    + '"skips":["2026-12-27","2026-12-28","bad"],"pauseUntil":"2026-13-01","received":["2026-12-06","2026-12-20"]}');
  assert.ok(v);
  assert.equal(v.wrap, 'kraft');
  assert.deepEqual(v.stems, { rose: 3 });
  assert.deepEqual(v.skips, ['2026-12-27']);
  assert.equal(v.pauseUntil, null);
  assert.deepEqual(v.received, ['2026-12-20'], 'a mark on a day that is not a delivery is dropped');
});
