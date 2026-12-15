// The codes and keys of bookings made on this device, so people can come back without typing anything.
import { site } from '../../../api/src/site';
export interface Mine { code: string; key: string }
const KEY = `${site.store}mine`;
export function mine(storage: Pick<Storage, 'getItem'> = localStorage): Mine[] {
  try {
    const list: unknown = JSON.parse(storage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((m): m is Mine => typeof m?.code === 'string' && typeof m?.key === 'string').slice(0, 8) : [];
  } catch { return []; }
}
export function remember(m: Mine, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  try { storage.setItem(KEY, JSON.stringify([m, ...mine(storage).filter((x) => x.code !== m.code)].slice(0, 8))); } catch { /* the code still works by hand */ }
}
/** "CODE.key" from a private link. */
export function fromLink(search: string): Mine | null {
  const m = /^([A-Z0-9-]{4,24})\.([\w-]{10,64})$/.exec(new URLSearchParams(search).get('booking') ?? '');
  return m && { code: m[1], key: m[2] };
}
export const linkFor = (m: Mine, page: string) => { const u = new URL(page); u.search = `?booking=${m.code}.${m.key}`; u.hash = '#/manage'; return u.href; };
