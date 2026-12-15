// Privacy centre: which saved items belong to this site, and the backup file. Pure, no DOM.
export const PREFIXES: string[] = ['zahra-florist:'];
const SITE = 'zahra-florist';
const MAX_FILE = 2_000_000;

export interface Item { key: string; value: string }

/** Other sites can share the same address, so only keys with this site's own prefixes count. */
export const isOurs = (key: string) => key.startsWith(`${SITE}:`) || PREFIXES.some((p) => key.startsWith(p));

export const ownItems = (all: Item[]): Item[] => all.filter((i) => isOurs(i.key)).sort((a, b) => a.key.localeCompare(b.key));

/** "site:lost-pet" becomes "lost pet": readable, and still true to what is stored. */
export function labelFor(key: string): string {
  const prefix = [`${SITE}:`, ...PREFIXES].find((p) => key.startsWith(p)) ?? '';
  return key.slice(prefix.length).replace(/-v\d+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_:.]+/g, ' ').trim().toLowerCase() || key;
}

/** Size of an item as text: bytes under 1 KB, else KB with one decimal. */
export function sizeOf(i: Item): string {
  const b = new TextEncoder().encode(i.key + i.value).length;
  return b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`;
}

export const buildBackup = (items: Item[], now: Date) =>
  JSON.stringify({ site: SITE, version: 1, savedAt: now.toISOString(), items: Object.fromEntries(ownItems(items).map((i) => [i.key, i.value])) }, null, 2);

export type Backup = { ok: true; items: Item[] } | { ok: false; why: 'file' | 'site' | 'empty' };

/** Reads a backup file. Anything that is not ours, or not text, is left out. */
export function readBackup(text: string): Backup {
  if (text.length > MAX_FILE) return { ok: false, why: 'file' };
  let v: unknown;
  try { v = JSON.parse(text); } catch { return { ok: false, why: 'file' }; }
  if (!v || typeof v !== 'object') return { ok: false, why: 'file' };
  const { site, items } = v as { site?: unknown; items?: unknown };
  if (site !== SITE) return { ok: false, why: 'site' };
  if (!items || typeof items !== 'object') return { ok: false, why: 'file' };
  const list = Object.entries(items).filter((e): e is [string, string] => typeof e[1] === 'string' && isOurs(e[0])).map(([key, value]) => ({ key, value }));
  return list.length ? { ok: true, items: list } : { ok: false, why: 'empty' };
}
