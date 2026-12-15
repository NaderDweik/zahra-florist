import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { basePath, filesToSave, manifestFor, workerSource } from '../src/features/offline-app/logic';
import { meta } from '../src/site/meta';

test('the base path works at the root and under a folder', () => {
  assert.equal(basePath('/'), '/');
  assert.equal(basePath('/repo'), '/repo/');
  assert.equal(basePath('/repo/'), '/repo/');
});

test('each language opens its own page, inside one scope', () => {
  const ar = manifestFor(meta, 'ar', '/repo');
  assert.equal(ar.start_url, '/repo/ar/');
  assert.equal(ar.scope, '/repo/');
  assert.equal(ar.dir, 'rtl');
  assert.equal(manifestFor(meta, 'en', '/').start_url, '/');
});

test('only this site is saved, each file once', () => {
  const files = filesToSave(['a.js', '/repo/a.js?v=1', '/repo/b.css#x', '/other/c.js', 'https://fonts.example/d.woff', 'http://['], 'https://x.test', '/repo/');
  assert.deepEqual(files, ['/repo/a.js', '/repo/b.css']);
});

interface FakeEvent { waitUntil(p: Promise<unknown>): void }
test('a new version deletes its own old copies and nothing else', async () => {
  const names = ['zahra-florist-offline-1', 'zahra-florist-offline-2', 'another-site-offline-1'];
  const on: Record<string, (e: FakeEvent) => void> = {};
  const self = { addEventListener: (n: string, f: (e: FakeEvent) => void) => { on[n] = f; }, clients: { claim: async () => {} }, skipWaiting: async () => {} };
  const caches = { keys: async () => [...names], delete: async (k: string) => { names.splice(names.indexOf(k), 1); } };
  vm.runInNewContext(workerSource('zahra-florist', '2', '/repo/'), { self, caches, location: { origin: 'https://x.test' }, URL, Response, fetch });
  let work: Promise<unknown> = Promise.resolve();
  on.activate({ waitUntil: (p) => { work = p; } });
  await work;
  assert.deepEqual(names, ['zahra-florist-offline-2', 'another-site-offline-1']);
});
