// The shapes every route works with. The same routes run in the Worker and, for the demo, inside the page.
import type { Store } from './store';

export interface Req { method: string; path: string; query: URLSearchParams; body: Record<string, unknown>; token: string; client: string; /** who is signed in, on staff addresses */ staff?: string }
export interface Res { status: number; body: unknown }
export interface Ctx { store: Store; secret: string; staffHash: string; now: Date }
export interface Route { method: 'GET' | 'POST'; path: string; staff?: boolean; run: (req: Req, ctx: Ctx) => Promise<Res> }

export const ok = (body: unknown, status = 200): Res => ({ status, body });
export const fail = (status: number, code: string, message: string): Res => ({ status, body: { error: { code, message } } });
/** Text from a request, trimmed, or '' when it is something else. */
export const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
