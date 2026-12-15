import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attributesFor, DEFAULTS, isDefault, parseComfort } from '../src/features/comfort-settings/logic';

test('nothing saved, or junk, gives the normal look', () => {
  for (const raw of [null, '', '{oops', '42', 'null', '[]']) assert.deepEqual(parseComfort(raw), DEFAULTS, String(raw));
});

test('one damaged value does not lose the other choices', () => {
  assert.deepEqual(parseComfort('{"size":"huge","contrast":true,"font":"yes","motion":true}'), { size: 'normal', contrast: true, font: false, motion: true });
});

test('saved choices come back the same', () => {
  const c = { size: 'larger', contrast: true, font: true, motion: false } as const;
  assert.deepEqual(parseComfort(JSON.stringify(c)), c);
});

test('the normal look leaves no attributes behind', () => {
  assert.equal(isDefault(DEFAULTS), true);
  assert.equal(isDefault({ ...DEFAULTS, size: 'large' }), false);
  assert.equal(attributesFor({ ...DEFAULTS, size: 'large' })['data-kt-size'], 'large');
});
