import type { APIRoute } from 'astro';
import { workerSource } from '../features/offline-app/logic';

// A new build gets a new version, so the browser installs the new worker and drops the old copy.
export const GET: APIRoute = () =>
  new Response(workerSource('zahra-florist', String(Date.now()), import.meta.env.BASE_URL), { headers: { 'content-type': 'text/javascript' } });
