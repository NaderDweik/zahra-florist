import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, isOurs, labelFor, ownItems, PREFIXES, readBackup, sizeOf } from '../src/features/privacy-centre/logic';

const key = `${PREFIXES[0]}my-list`;
const items = [{ key, value: '[1,2]' }, { key: 'someone-else:cart', value: 'x' }];

test('only items of this site are listed, never those of a neighbour on the same address', () => {
  assert.deepEqual(ownItems(items).map((i) => i.key), [key]);
  assert.equal(isOurs('someone-else:cart'), false);
  assert.equal(isOurs('zahra-florist:comfort'), true);
});

test('a backup comes back the same and leaves out other data', () => {
  const got = readBackup(buildBackup(items, new Date(0)));
  assert.deepEqual(got, { ok: true, items: [{ key, value: '[1,2]' }] });
});

test('files that are not our backups are refused with a reason', () => {
  assert.deepEqual(readBackup('not json'), { ok: false, why: 'file' });
  assert.deepEqual(readBackup('null'), { ok: false, why: 'file' });
  assert.deepEqual(readBackup('{"site":"elsewhere","items":{}}'), { ok: false, why: 'site' });
  assert.deepEqual(readBackup('{"site":"zahra-florist","items":{"elsewhere:x":"1"}}'), { ok: false, why: 'empty' });
  assert.deepEqual(readBackup(`{"site":"zahra-florist","items":{"${key}":5}}`), { ok: false, why: 'empty' }, 'values must be text');
});

test('names and sizes are readable', () => {
  assert.equal(labelFor(key), 'my list');
  assert.equal(sizeOf({ key: 'ab', value: 'cd' }), '4 B');
  assert.equal(sizeOf({ key: '', value: 'x'.repeat(1536) }), '1.5 KB');
});
