// Both stores the API can run on, so each test proves the same thing for the Worker and for the demo.
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handle } from '../../api/src/app';
import type { Ctx } from '../../api/src/http';
import { sqlStore, type Database, type Statement } from '../../api/src/sql-store';
import type { Row, Store } from '../../api/src/store';
import { deviceStore } from '../../src/features/api-client/device-store';

const dir = new URL('../../api/migrations/', import.meta.url);
export function sqlite(): Database {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(new URL(f, dir), 'utf8'));
  return {
    prepare(sql) {
      const make = (values: (string | number | null)[]): Statement => ({
        bind: (...v) => make(v),
        all: async () => ({ results: db.prepare(sql).all(...values).map((r) => ({ ...r })) as Row[] }),
        run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }),
      });
      return make([]);
    },
  };
}
export function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
export const stores: [string, () => Store][] = [
  ['sql', () => sqlStore(sqlite())],
  ['browser', () => deviceStore(memoryStorage(), 't.')],
];

/** A Wednesday, 10:00 in Amman. */
export const NOW = new Date('2027-03-03T07:00:00Z');
export function client(store: Store, now = NOW, extra: Partial<Ctx> = {}) {
  const ctx = { store, secret: 'test-secret', staffHash: '', now, ...extra } as Ctx;
  const call = async (method: string, address: string, body: Record<string, unknown> = {}, token = '', from = 'c1') => {
    const url = new URL(address, 'http://x');
    const r = await handle({ method, path: url.pathname, query: url.searchParams, body, token, client: from }, ctx);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: r.status, body: r.body as any, code: (r.body as { error?: { code: string } }).error?.code };
  };
  return Object.assign(call, { ctx });
}
