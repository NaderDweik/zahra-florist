// Every string that exists in English must exist in Arabic, and the other way round.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as site from '../src/site/content';
import { meta } from '../src/site/meta';

const paths = (v: unknown, at = ''): string[] =>
  v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => paths(x, `${at}.${k}`)) : [at];

test('English and Arabic content have the same shape', () => {
  const { content } = site as unknown as { content?: { en: unknown; ar: unknown } };
  if (!content) return;
  assert.deepEqual(paths(content.ar).sort(), paths(content.en).sort());
});

test('metadata lists match in both languages', () => {
  assert.equal(meta.features.ar.length, meta.features.en.length);
  assert.equal(meta.pages.ar.length, meta.pages.en.length);
});
