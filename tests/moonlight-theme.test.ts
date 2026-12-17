import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTheme, resolveTheme } from '../src/features/moonlight-theme/logic';
import { en, ar } from '../src/features/moonlight-theme/strings';

test('unknown or missing stored values fall back to System', () => {
  assert.equal(parseTheme(null), 'system');
  assert.equal(parseTheme(undefined), 'system');
  assert.equal(parseTheme(''), 'system');
  assert.equal(parseTheme('MOON'), 'system');
  assert.equal(parseTheme('{"theme":"moon"}'), 'system');
  assert.equal(parseTheme('constructor'), 'system');
});

test('known choices are kept', () => {
  assert.equal(parseTheme('light'), 'light');
  assert.equal(parseTheme('moon'), 'moon');
  assert.equal(parseTheme('system'), 'system');
});

test('an explicit choice wins over the system setting', () => {
  assert.equal(resolveTheme('moon', false), true);
  assert.equal(resolveTheme('light', true), false);
});

test('System follows the device, in both directions', () => {
  assert.equal(resolveTheme('system', true), true);
  assert.equal(resolveTheme('system', false), false);
});

test('the labels exist in both languages and are not empty', () => {
  for (const v of [en, ar]) {
    assert.ok(v.legend && v.system && v.light && v.moon);
  }
  assert.match(ar.moon, /[؀-ۿ]/);
});
