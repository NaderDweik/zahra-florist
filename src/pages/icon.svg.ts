import type { APIRoute } from 'astro';
import { mark } from '../site/mark';

export const GET: APIRoute = () => new Response(mark, { headers: { 'content-type': 'image/svg+xml' } });
