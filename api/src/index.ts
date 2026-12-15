// Cloudflare Worker around the API: origins, JSON, and errors that never show what went wrong inside.
import { handle } from './app';
import { fail, type Ctx, type Res } from './http';
import { prepareReminders } from './messages';
import { addDays, localNow } from './rules';
import { sqlStore, type Database } from './sql-store';

export interface Env {
  DB: Database;
  /** long random text, set with `wrangler secret put SECRET` */
  SECRET?: string;
  /** made with api/hash.ts, set with `wrangler secret put STAFF_HASH` */
  STAFF_HASH?: string;
  /** sites allowed to call this API, separated by commas */
  ORIGINS?: string;
}
const MAX_BODY = 10_000;
export const context = (env: Env): Ctx => ({ store: sqlStore(env.DB), secret: env.SECRET ?? '', staffHash: env.STAFF_HASH ?? '', now: new Date() });

export default {
  /** Runs on the timer in wrangler.jsonc. */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    const ctx = context(env);
    await prepareReminders(ctx);
    await ctx.store.remove('attempts', { at: ['', new Date(ctx.now.getTime() - 2 * 864e5).toISOString()] });
    // names and numbers are not kept for ever
    await ctx.store.remove('outbox', { day: ['', addDays(localNow(ctx.now).day, -7)] });
    await ctx.store.remove('activity', { day: ['', addDays(localNow(ctx.now).day, -35)] });
  },
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin') ?? '';
    const allowed = (env.ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean).includes(origin);
    const headers: Record<string, string> = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' };
    if (allowed) headers['access-control-allow-origin'] = origin;
    const send = (r: Res) => new Response(JSON.stringify(r.body), { status: r.status, headers });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...headers, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' } });
    }
    if (!env.SECRET) return send(fail(503, 'setup', 'The service is not set up yet.'));
    try {
      const url = new URL(request.url);
      let body: unknown = {};
      if (request.method === 'POST') {
        const raw = await request.text();
        if (raw.length > MAX_BODY) return send(fail(413, 'size', 'The request is too large.'));
        try { body = JSON.parse(raw || '{}'); } catch { return send(fail(400, 'json', 'The request is not valid JSON.')); }
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return send(fail(400, 'json', 'The request must be a JSON object.'));
      return send(await handle({
        method: request.method, path: url.pathname.replace(/\/+$/, '') || '/', query: url.searchParams, body: body as Record<string, unknown>,
        token: (request.headers.get('authorization') ?? '').replace(/^Bearer /, ''), client: request.headers.get('cf-connecting-ip') ?? 'unknown',
      }, context(env)));
    } catch (e) {
      console.error(e);
      return send(fail(500, 'server', 'Something went wrong. Please try again.'));
    }
  },
};
