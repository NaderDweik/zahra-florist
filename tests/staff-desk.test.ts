import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkPasscode, hashPasscode, newSession, staffName } from '../api/src/auth';
import { routes } from '../api/src/app';
import { DEMO_HASH, DEMO_PASSCODE } from '../src/features/staff-desk/demo';
import { client, NOW, stores } from './support/stores';

test('a passcode is checked against its slow hash', async () => {
  const hash = await hashPasscode('correct horse');
  assert.ok(await checkPasscode('correct horse', hash));
  assert.ok(!(await checkPasscode('correct horsf', hash)));
  assert.notEqual(hash, await hashPasscode('correct horse'), 'the salt is new each time');
  for (const bad of ['', 'x', '0.a.b', 'a.b.']) assert.ok(!(await checkPasscode('', bad)), bad);
  assert.ok(await checkPasscode(DEMO_PASSCODE, DEMO_HASH));
});
test('sessions end after eight hours and cannot be changed', async () => {
  const ctx = { secret: 's', now: NOW } as Parameters<typeof newSession>[0];
  const token = await newSession(ctx, 'سارة');
  assert.equal(await staffName(ctx, token), 'سارة');
  assert.equal(await staffName({ ...ctx, now: new Date(NOW.getTime() + 8 * 3600e3) }, token), '');
  assert.equal(await staffName({ ...ctx, secret: 't' }, token), '');
  const [, sig] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ name: 'x', until: 9e15 })).toString('base64url');
  for (const t of ['', '.', 'a.b', `${forged}.${sig}`]) assert.equal(await staffName(ctx, t), '');
});
test('every staff address needs a session', async () => {
  const call = client(stores[0][1]());
  for (const r of routes.filter((x) => x.path.startsWith('/staff/') && x.path !== '/staff/sign-in')) {
    assert.ok(r.staff, r.path);
    assert.equal((await call(r.method, r.path)).code, 'signin', r.path);
  }
});
for (const [name, make] of stores) {
  test(`${name}: signing in works, and guessing is stopped`, async () => {
    const call = client(make(), NOW, { staffHash: DEMO_HASH });
    const r = await call('POST', '/staff/sign-in', { name: 'Sara', passcode: DEMO_PASSCODE });
    assert.equal(r.status, 200);
    const today = await call('GET', '/staff/today', {}, r.body.token);
    assert.equal(today.status, 200);
    assert.equal(today.body.guests, 0);
    for (let i = 0; i < 4; i++) assert.equal((await call('POST', '/staff/sign-in', { name: 'Sara', passcode: `no${i}` })).code, 'passcode');
    assert.equal((await call('POST', '/staff/sign-in', { name: 'Sara', passcode: DEMO_PASSCODE })).code, 'slow');
  });
}
