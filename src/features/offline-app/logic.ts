// Offline app: the manifest, the service worker source and the list of files to save. Pure, no DOM.
import type { DemoMeta, Lang } from '../../types';

/** Base path with one slash at each end: "/" or "/repo/". */
export const basePath = (base: string) => `/${base.split('/').filter(Boolean).join('/')}/`.replace('//', '/');

export function manifestFor(meta: Pick<DemoMeta, 'name' | 'tagline' | 'themeColor'>, lang: Lang, base: string) {
  const root = basePath(base);
  const start = lang === 'ar' ? `${root}ar/` : root;
  return {
    id: start,
    name: meta.name[lang],
    short_name: meta.name[lang],
    description: meta.tagline[lang],
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    start_url: start,
    scope: root,
    display: 'standalone',
    background_color: meta.themeColor,
    theme_color: meta.themeColor,
    icons: [{ src: `${root}icon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}

/** Same-site files a page uses, without repeats, queries or hashes. Anything outside the base path is left out. */
export function filesToSave(urls: string[], origin: string, base: string): string[] {
  const root = basePath(base);
  const out = new Set<string>();
  for (const u of urls) {
    try {
      const url = new URL(u, origin + root);
      if (url.origin === origin && url.pathname.startsWith(root)) out.add(url.pathname);
    } catch { /* not an address */ }
  }
  return [...out];
}

/**
 * The service worker. Pages: network first, saved copy when offline. Files: saved copy first, as their names change with
 * each build. It only answers for this site's own path, and only deletes this site's old copies.
 */
export const workerSource = (slug: string, version: string, base: string) => `
const ROOT = ${JSON.stringify(basePath(base))};
const PREFIX = ${JSON.stringify(`${slug}-offline-`)};
const CACHE = PREFIX + ${JSON.stringify(version)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([ROOT, ROOT + 'ar/', ROOT + 'icon.svg'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const keep = (req, res) => {
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
  return res;
};
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(ROOT)) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => keep(url.pathname, r)).catch(async () => {
      const c = await caches.open(CACHE);
      return (await c.match(url.pathname)) || (await c.match(url.pathname.startsWith(ROOT + 'ar') ? ROOT + 'ar/' : ROOT)) || Response.error();
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(url.pathname)).then((hit) => hit || fetch(e.request).then((r) => keep(url.pathname, r))));
});
`;
