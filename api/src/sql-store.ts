// The store on Cloudflare D1. Values are always bound; names come only from the table list.
import { tables, type Row, type Store, type Table, type TableName, type Value, type Where } from './store';

export interface Statement {
  bind(...values: Value[]): Statement;
  all(): Promise<{ results: Row[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface Database { prepare(sql: string): Statement }

export function sqlStore(db: Database): Store {
  const names = (table: TableName, row: object) => {
    const known = (tables[table] as Table).columns;
    const cols = Object.keys(row);
    const odd = cols.find((c) => !known.includes(c));
    if (odd) throw new Error(`Unknown column ${odd}`);
    return cols;
  };
  const clause = (table: TableName, where: Where) => {
    const parts: string[] = [];
    const values: Value[] = [];
    for (const c of names(table, where)) {
      const v = where[c];
      if (v === null) parts.push(`${c} IS NULL`);
      else if (Array.isArray(v)) { parts.push(`${c} BETWEEN ? AND ?`); values.push(...v); }
      else { parts.push(`${c} = ?`); values.push(v); }
    }
    return { sql: parts.length ? ` WHERE ${parts.join(' AND ')}` : '', values };
  };
  return {
    async list(table, where = {}) {
      const c = clause(table, where);
      return (await db.prepare(`SELECT * FROM ${table}${c.sql}`).bind(...c.values).all()).results;
    },
    async insert(table, row) {
      const cols = names(table, row);
      const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')}) ON CONFLICT DO NOTHING`;
      return (await db.prepare(sql).bind(...cols.map((c) => row[c])).run()).meta.changes > 0;
    },
    async remove(table, where) {
      const c = clause(table, where);
      return (await db.prepare(`DELETE FROM ${table}${c.sql}`).bind(...c.values).run()).meta.changes;
    },
    async update(table, where, set) {
      const cols = names(table, set);
      const c = clause(table, where);
      const sql = `UPDATE OR IGNORE ${table} SET ${cols.map((k) => `${k} = ?`).join(', ')}${c.sql}`;
      return (await db.prepare(sql).bind(...cols.map((k) => set[k]), ...c.values).run()).meta.changes;
    },
  };
}
