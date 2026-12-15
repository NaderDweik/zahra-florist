// The same store, kept in this browser. Used while no API address is set, with example bookings underneath.
// Only rows that were added or changed here are saved; the examples are made again each time.
import { tables, type Row, type Store, type Table, type TableName, type Where } from '../../../api/src/store';

export type Examples = (table: TableName) => Row[];
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

export function deviceStore(storage: Storage, prefix: string, examples: Examples = () => []): Store {
  const def = (t: TableName): Table => tables[t];
  const join = (cols: string[], r: Row) => JSON.stringify(cols.map((c) => r[c] ?? null));
  const free = (cols: string[], r: Row) => cols.some((c) => r[c] === null || r[c] === undefined);

  const saved = (t: TableName): Row[] => {
    try {
      const list: unknown = JSON.parse(storage.getItem(prefix + t) ?? '[]');
      return Array.isArray(list) ? list.filter((r): r is Row => !!r && typeof r === 'object' && !free(def(t).key, r as Row)) : [];
    } catch { return []; }
  };
  const all = (t: TableName): Row[] => {
    const mine = saved(t);
    const { key, unique } = def(t);
    const seen = [key, ...unique].map((cols) => ({ cols, has: new Set(mine.filter((r) => !free(cols, r)).map((r) => join(cols, r))) }));
    return [...mine, ...examples(t).filter((r) => seen.every(({ cols, has }) => free(cols, r) || !has.has(join(cols, r))))];
  };
  const save = (t: TableName, changed: Row[]) => {
    const { key } = def(t);
    const ids = new Set(changed.map((r) => join(key, r)));
    storage.setItem(prefix + t, JSON.stringify([...saved(t).filter((r) => !ids.has(join(key, r))), ...changed]));
  };
  const fits = (r: Row, where: Where) => Object.entries(where).every(([c, v]) =>
    Array.isArray(v) ? String(r[c] ?? '') >= v[0] && String(r[c] ?? '') <= v[1] : (r[c] ?? null) === v);
  const clash = (t: TableName, r: Row, others: Row[]) => [def(t).key, ...def(t).unique].some((cols) =>
    !free(cols, r) && others.some((o) => !free(cols, o) && join(cols, o) === join(cols, r)));

  return {
    async list(t, where = {}) { return all(t).filter((r) => fits(r, where)).map((r) => ({ ...r })); },
    async insert(t, row) {
      if (clash(t, row, all(t))) return false;
      save(t, [row]);
      return true;
    },
    async remove(t, where) {
      const mine = saved(t);
      const kept = mine.filter((r) => !fits(r, where));
      if (kept.length < mine.length) storage.setItem(prefix + t, JSON.stringify(kept));
      return mine.length - kept.length;
    },
    async update(t, where, set) {
      const rows = all(t);
      const hit = rows.filter((r) => fits(r, where));
      const rest = rows.filter((r) => !hit.includes(r));
      const next: Row[] = [];
      for (const r of hit) {
        const n = { ...r, ...set };
        if (!clash(t, n, [...rest, ...next])) next.push(n);
      }
      if (next.length) save(t, next);
      return next.length;
    },
  };
}
