// Real photos for the demo sites (Unsplash, hotlinked from its CDN as the API guidelines require).
// The picks live in src/site/photos.json.
import photos from './site/photos.json';

export interface DemoPhoto {
  id: string;
  raw: string;
  w: number;
  h: number;
  color: string;
  blur?: string;
  alt: { en: string; ar: string };
  author: string;
  authorUrl: string;
  link: string;
}
export type PhotoSet = Record<string, DemoPhoto>;

/** All picked photos, keyed by slot id. */
export function photosFor(_slug?: string): PhotoSet {
  return photos as PhotoSet;
}

/** Unsplash imgix URL for a given box. `ar` = width/height of the crop box; crop prefers faces, then detail. */
export function photoUrl(p: DemoPhoto, w: number, ar?: number, q = 72): string {
  const u = new URL(p.raw);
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

// client-side scripts: import { rawUrl } from '../photo-url' (keeps the photo registry out of the browser bundle)
export { rawUrl } from './photo-url';

export const UTM = 'utm_source=nibnee_demos&utm_medium=referral';
