// How pages talk to the API: over the network when an address is set at build time, otherwise the same code in the page.
import { handle } from '../../../api/src/app';
import type { Ctx } from '../../../api/src/http';
import { site } from '../../../api/src/site';
import { deviceStore } from './device-store';
import { examples } from './examples';
import { DEMO_HASH } from '../staff-desk/demo';

const base = String(import.meta.env.PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const isDemo = !base;
export type Answer<T> = { ok: true; data: T } | { ok: false; code: string };

function deviceSecret(): string {
  const key = `${site.store}secret`;
  let s = localStorage.getItem(key);
  if (!s) {
    s = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(key, s);
  }
  return s;
}
async function deviceContext(): Promise<Ctx> {
  const now = new Date();
  return { store: deviceStore(localStorage, site.store, examples(now)), secret: deviceSecret(), staffHash: DEMO_HASH, now };
}

export async function api<T>(method: 'GET' | 'POST', address: string, body: Record<string, unknown> = {}, token = ''): Promise<Answer<T>> {
  try {
    let status: number;
    let data: unknown;
    if (isDemo) {
      const url = new URL(address, 'http://device');
      const r = await handle({ method, path: url.pathname, query: url.searchParams, body, token, client: 'device' }, await deviceContext());
      ({ status, body: data } = r);
    } else {
      const r = await fetch(base + address, {
        method,
        headers: { ...(method === 'POST' && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) },
        body: method === 'POST' ? JSON.stringify(body) : undefined,
      });
      status = r.status;
      data = await r.json();
    }
    if (status < 300) return { ok: true, data: data as T };
    return { ok: false, code: (data as { error?: { code?: string } })?.error?.code ?? 'server' };
  } catch {
    return { ok: false, code: isDemo ? 'storage' : 'network' };
  }
}
