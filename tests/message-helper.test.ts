import { test } from 'node:test';
import assert from 'node:assert/strict';
import { occasionIds } from '../src/site/content';
import { CARD_LIMIT } from '../src/site/logic';
import { TONES, NAME_LIMIT, cleanName, draftFor, optionCount } from '../src/features/message-helper/logic';
import { en, ar } from '../src/features/message-helper/strings';

const LONGEST = 'Maximilian Alexandrina Wilhelmina'.slice(0, NAME_LIMIT); // a full-length name

test('every occasion and tone has at least two drafts, in both languages', () => {
  for (const pool of [en.drafts, ar.drafts]) {
    for (const o of occasionIds) for (const t of TONES) assert.ok(optionCount(pool, o, t) >= 2, `${o}/${t}`);
  }
});

test('every draft has the name placeholder and no em dashes', () => {
  for (const pool of [en.drafts, ar.drafts]) {
    for (const byTone of Object.values(pool)) for (const list of Object.values(byTone)) for (const text of list) {
      assert.match(text, /\{name\}/);
      assert.doesNotMatch(text, /—/);
    }
  }
});

test('the Arabic drafts have the same occasions, tones and option counts as the English', () => {
  for (const o of occasionIds) for (const t of TONES) assert.equal(optionCount(ar.drafts, o, t), optionCount(en.drafts, o, t));
});

test('every draft fits the card limit even with the longest name', () => {
  for (const pool of [en.drafts, ar.drafts]) {
    for (const o of occasionIds) for (const t of TONES) {
      for (let v = 0; v < optionCount(pool, o, t); v++) {
        const text = draftFor(pool, o, t, v, LONGEST);
        assert.ok(text.length <= CARD_LIMIT, `${o}/${t}/${v} is ${text.length} long`);
        assert.ok(!text.includes('{name}'));
      }
    }
  }
});

test('variants cycle, and negative or large variant numbers still pick a real draft', () => {
  const first = draftFor(en.drafts, 'thanks', 'warm', 0, 'Dana');
  assert.equal(draftFor(en.drafts, 'thanks', 'warm', 2, 'Dana'), first);
  assert.equal(draftFor(en.drafts, 'thanks', 'warm', -2, 'Dana'), first);
  assert.notEqual(draftFor(en.drafts, 'thanks', 'warm', 1, 'Dana'), first);
});

test('no name, or only spaces, gives no draft', () => {
  assert.equal(draftFor(en.drafts, 'birthday', 'warm', 0, ''), '');
  assert.equal(draftFor(en.drafts, 'birthday', 'warm', 0, '   \n '), '');
});

test('unknown occasion or tone gives no draft', () => {
  assert.equal(draftFor(en.drafts, 'funeral-party', 'warm', 0, 'Dana'), '');
  assert.equal(draftFor(en.drafts, 'birthday', 'angry', 0, 'Dana'), '');
  assert.equal(draftFor(en.drafts, 'constructor', 'warm', 0, 'Dana'), '');
});

test('the name is cleaned, trimmed and capped before it goes into a draft', () => {
  assert.equal(cleanName('  Lina   and\tOmar  '), 'Lina and Omar');
  assert.equal(cleanName('x'.repeat(60)).length, NAME_LIMIT);
  const text = draftFor(en.drafts, 'anniversary', 'warm', 0, '  Lina   Omar  ');
  assert.ok(text.includes('Lina Omar'));
  assert.ok(!text.includes('  '));
});

test('a name is inserted as plain text, so markup stays as typed', () => {
  const text = draftFor(en.drafts, 'sympathy', 'formal', 0, '<b>Sara</b>');
  assert.ok(text.includes('<b>Sara</b>'));
});
