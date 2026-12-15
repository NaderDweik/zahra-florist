import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stems } from '../src/site/content';
import { LIMITS, RECIPES, SPARE, budgetCheck, parseBudget, parseCount, planFor, unitCost } from '../src/features/wedding-planner/logic';
import { en, ar } from '../src/features/wedding-planner/strings';

const defaults = { tables: 10, bridesmaids: 4, buttonholes: 6, budget: null };

test('a bouquet recipe costs what its stems cost at the shop prices', () => {
  assert.equal(unitCost({ rose: 1 }), 1.5);
  assert.equal(unitCost(RECIPES.bridal), 21.5, '12 roses, 4 baby’s breath, 2 eucalyptus');
  assert.equal(unitCost(RECIPES.buttonhole), 2.25);
  assert.equal(unitCost({ mystery: 9 }), 0, 'unknown stems cost nothing and do not break the total');
});

test('the default plan gives one line per item, with the total cost', () => {
  const r = planFor(defaults);
  assert.deepEqual(r.lines.map((l) => [l.item, l.qty]), [['bridal', 1], ['bridesmaid', 4], ['buttonhole', 6], ['table', 10]]);
  assert.equal(r.lines.find((l) => l.item === 'table')!.cost, 170);
  assert.equal(r.total, 251, '21.50 + 46.00 + 13.50 + 170.00');
});

test('stems in all count every stem for every item, before the spare', () => {
  const r = planFor(defaults);
  // bridal 18, bridesmaid 10 each, buttonhole 2 each, table 13 each
  assert.equal(r.stemCount, 18 + 4 * 10 + 6 * 2 + 10 * 13);
});

test('the order adds the spare, rounds up, and lists only stems that are needed', () => {
  const r = planFor(defaults);
  // roses: 12 bridal + 6 x 4 bridesmaids + 1 x 6 buttonholes + 4 x 10 tables = 82, plus 10% = 90.2, rounded up
  assert.equal(r.order.rose, Math.ceil(82 * (1 + SPARE)));
  assert.equal(r.order.rose, 91);
  assert.ok(Object.values(r.order).every((n) => n > 0));
  assert.equal(Object.keys(r.order).includes('lily'), false, 'lilies are not in any recipe');
  assert.equal(r.orderCount, Object.values(r.order).reduce((n, v) => n + v, 0));
});

test('an item with no quantity is left off the list, so no tables means no table line', () => {
  const r = planFor({ tables: 0, bridesmaids: 0, buttonholes: 0, budget: null });
  assert.deepEqual(r.lines.map((l) => l.item), ['bridal']);
  assert.equal(r.total, 21.5);
  assert.equal(r.order.peony, undefined, 'no tables means no peonies to order');
});

test('the order cost counts the spare stems, and is never less than the list cost', () => {
  const r = planFor(defaults);
  assert.equal(r.orderCost, unitCost(r.order));
  assert.ok(r.orderCost > r.total, 'spare stems are paid for');
  assert.equal(planFor({ ...defaults, tables: 0, bridesmaids: 0, buttonholes: 0 }).orderCost, unitCost(planFor({ ...defaults, tables: 0, bridesmaids: 0, buttonholes: 0 }).order));
});

test('the budget check says nothing without a budget, and how much is left when within it', () => {
  assert.deepEqual(budgetCheck(defaults), { kind: 'none' });
  const cost = planFor(defaults).orderCost;
  assert.deepEqual(budgetCheck({ ...defaults, budget: cost + 49 }), { kind: 'within', left: 49 });
  assert.deepEqual(budgetCheck({ ...defaults, budget: cost }), { kind: 'within', left: 0 }, 'exactly on budget is within it');
});

test('a budget that covers the list but not the spare stems counts as over', () => {
  const r = planFor(defaults);
  const c = budgetCheck({ ...defaults, budget: r.total });
  assert.equal(c.kind, 'over');
});

test('over budget, the check says by how much and how many tables would fit', () => {
  const full = planFor(defaults).orderCost;
  const c = budgetCheck({ ...defaults, budget: 200 });
  assert.equal(c.kind, 'over');
  if (c.kind !== 'over') return;
  assert.equal(c.by, Math.round((full - 200) * 100) / 100);
  const n = c.tablesThatFit!;
  assert.ok(n > 0 && n < 10);
  assert.ok(planFor({ ...defaults, tables: n }).orderCost <= 200, 'that many tables fit');
  assert.ok(planFor({ ...defaults, tables: n + 1 }).orderCost > 200, 'one more would not');
});

test('over budget even without tables gives no table count', () => {
  const c = budgetCheck({ ...defaults, budget: 50 });
  assert.equal(c.kind === 'over' && c.tablesThatFit, null);
  const none = budgetCheck({ ...defaults, tables: 0, budget: 5 });
  assert.equal(none.kind === 'over' && none.tablesThatFit, null, 'no tables asked for, so none to drop');
});

test('when only the table centrepieces are too many, zero tables is the answer if even one does not fit', () => {
  const base = planFor({ ...defaults, tables: 0 }).orderCost;
  const c = budgetCheck({ ...defaults, budget: base + 1 });
  assert.equal(c.kind === 'over' && c.tablesThatFit, 0);
});

test('the table count never exceeds the tables asked for', () => {
  const full = planFor({ ...defaults, tables: 3 }).orderCost;
  const c = budgetCheck({ ...defaults, tables: 3, budget: full - 0.01 });
  assert.equal(c.kind === 'over' && c.tablesThatFit !== null && c.tablesThatFit < 3, true);
});

test('counts are whole numbers from 0 to the limit, and anything else is refused', () => {
  assert.equal(parseCount('0', LIMITS.tables), 0);
  assert.equal(parseCount(' 7 ', LIMITS.tables), 7);
  assert.equal(parseCount(String(LIMITS.tables), LIMITS.tables), LIMITS.tables);
  for (const bad of ['', '-1', '2.5', '1e2', 'ten', String(LIMITS.tables + 1)]) assert.equal(parseCount(bad, LIMITS.tables), null, bad);
});

test('a budget is blank for none, or an amount with at most two decimals', () => {
  assert.deepEqual(parseBudget('', LIMITS.budget), { ok: true, value: null });
  assert.deepEqual(parseBudget('600', LIMITS.budget), { ok: true, value: 600 });
  assert.deepEqual(parseBudget('12,5', LIMITS.budget), { ok: true, value: 12.5 });
  for (const bad of ['12.345', '-5', 'lots', String(LIMITS.budget + 1)]) assert.equal(parseBudget(bad, LIMITS.budget).ok, false, bad);
});

test('every stem in a recipe is a real stem in the shop', () => {
  const ids = new Set(stems.map((s) => s.id));
  for (const recipe of Object.values(RECIPES)) for (const id of Object.keys(recipe)) assert.ok(ids.has(id), id);
});

test('the Arabic copy has the same shape, and no em dashes', () => {
  assert.deepEqual(Object.keys(ar).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(ar.itemNames).sort(), Object.keys(en.itemNames).sort());
  for (const text of [en.lead, ar.lead, en.note, ar.note, en.link, ar.link]) assert.doesNotMatch(text, /—/);
});
