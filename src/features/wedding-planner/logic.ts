// Wedding flower planner: tables, the bridal party and buttonholes, to a full list with cost and a budget check.
// Pure functions, no DOM. Costs are flower costs only, from the shop's own stem prices.
import { stems, type Stem } from '../../site/content';
import type { Counts } from '../../site/logic';

export type Item = 'bridal' | 'bridesmaid' | 'buttonhole' | 'table';
export const RECIPES: Record<Item, Counts> = {
  bridal: { rose: 12, gypsophila: 4, eucalyptus: 2 },
  bridesmaid: { rose: 6, gypsophila: 2, eucalyptus: 2 },
  buttonhole: { rose: 1, eucalyptus: 1 },
  table: { peony: 3, rose: 4, gypsophila: 4, eucalyptus: 2 },
};
export const LIMITS = { tables: 60, bridesmaids: 12, buttonholes: 30, budget: 100000 } as const;
// Spare stems for breakage and mistakes. They are bought like any others, so the order cost and the budget check include them.
export const SPARE = 0.1;

export interface Plan { tables: number; bridesmaids: number; buttonholes: number; budget: number | null }
export interface Line { item: Item; qty: number; stemsEach: number; each: number; cost: number }
export interface Result {
  lines: Line[];
  total: number;
  /** What the stems to order cost, spare included. This is what a budget is checked against. */
  orderCost: number;
  stemCount: number;
  order: Counts;
  orderCount: number;
}

export const unitCost = (counts: Counts, catalogue: Stem[] = stems): number =>
  Math.round(catalogue.reduce((sum, s) => sum + (counts[s.id] ?? 0) * s.price, 0) * 100) / 100;

const sumStems = (counts: Counts) => Object.values(counts).reduce((n, v) => n + (v || 0), 0);

/** The full list for a plan: one line per item, the total cost, and the stems to order with the spare added. */
export function planFor(plan: Plan, catalogue: Stem[] = stems): Result {
  const qty: Record<Item, number> = {
    bridal: 1,
    bridesmaid: plan.bridesmaids,
    buttonhole: plan.buttonholes,
    table: plan.tables,
  };
  const lines: Line[] = (Object.keys(RECIPES) as Item[])
    .filter((item) => qty[item] > 0)
    .map((item) => {
      const each = unitCost(RECIPES[item], catalogue);
      return { item, qty: qty[item], stemsEach: sumStems(RECIPES[item]), each, cost: Math.round(each * qty[item] * 100) / 100 };
    });
  const totals: Counts = {};
  for (const item of Object.keys(RECIPES) as Item[]) {
    for (const [id, n] of Object.entries(RECIPES[item])) totals[id] = (totals[id] ?? 0) + n * qty[item];
  }
  const order: Counts = {};
  for (const s of catalogue) {
    const n = totals[s.id] ?? 0;
    if (n > 0) order[s.id] = Math.ceil(n * (1 + SPARE));
  }
  const total = Math.round(lines.reduce((sum, l) => sum + l.cost, 0) * 100) / 100;
  return {
    lines,
    total,
    orderCost: unitCost(order, catalogue),
    stemCount: Object.values(totals).reduce((n, v) => n + v, 0),
    order,
    orderCount: sumStems(order),
  };
}

export type BudgetCheck =
  | { kind: 'none' }
  | { kind: 'within'; left: number }
  | { kind: 'over'; by: number; tablesThatFit: number | null };

/**
 * Compares the cost of the stems to order (spare included) with a budget. When over, says how many tables
 * would fit, or null when the list is over even without table centrepieces.
 */
export function budgetCheck(plan: Plan, catalogue: Stem[] = stems): BudgetCheck {
  if (plan.budget === null) return { kind: 'none' };
  const budget = plan.budget;
  const cost = planFor(plan, catalogue).orderCost;
  if (cost <= budget) return { kind: 'within', left: Math.round((budget - cost) * 100) / 100 };
  let tablesThatFit: number | null = null;
  for (let t = plan.tables - 1; t >= 0 && plan.tables > 0; t--) {
    if (planFor({ ...plan, tables: t }, catalogue).orderCost <= budget) {
      tablesThatFit = t;
      break;
    }
  }
  return { kind: 'over', by: Math.round((cost - budget) * 100) / 100, tablesThatFit };
}

/** A whole number from a text field, from 0 up to max. Null when empty or not a whole number in range. */
export function parseCount(text: string, max: number): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n <= max ? n : null;
}

/** An optional amount in JOD. Blank is null (no budget set). Otherwise a number from 0 up to the limit, with up to two decimals. */
export function parseBudget(text: string, max: number): { ok: true; value: number | null } | { ok: false } {
  const t = text.trim().replace(',', '.');
  if (t === '') return { ok: true, value: null };
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false };
  const n = Number(t);
  return n <= max ? { ok: true, value: n } : { ok: false };
}
