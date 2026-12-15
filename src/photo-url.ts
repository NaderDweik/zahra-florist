// Tiny, dependency-free URL builder for Unsplash photos, safe to import from client <script>s.
/** Unsplash imgix URL for a raw photo URL; `ar` = width/height of the crop box. */
export function rawUrl(raw: string, w: number, ar?: number, q = 72): string {
  const u = new URL(raw);
  u.searchParams.set('auto', 'format');
  u.searchParams.set('q', String(q));
  u.searchParams.set('w', String(Math.round(w)));
  if (ar) {
    u.searchParams.set('h', String(Math.round(w / ar)));
    u.searchParams.set('fit', 'crop');
    u.searchParams.set('crop', 'faces,entropy');
  }
  return u.href;
}

