import type { APIRoute } from 'astro';
import { meta } from '../site/meta';
import { manifestFor } from '../features/offline-app/logic';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(manifestFor(meta, 'en', import.meta.env.BASE_URL)), { headers: { 'content-type': 'application/manifest+json' } });
