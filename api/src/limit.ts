// A limit on how often one visitor may try something. Each try takes a numbered place, so the count holds under a rush too.
import type { Ctx } from './http';

export async function allow({ store, now }: Ctx, what: string, client: string, max: number, minutes: number): Promise<boolean> {
  const span = Math.floor(now.getTime() / (minutes * 60e3));
  const bucket = `${what}|${client}|${span}`;
  const used = (await store.list('attempts', { bucket })).length;
  for (let n = used + 1; n <= max; n++) if (await store.insert('attempts', { bucket, n, at: now.toISOString() })) return true;
  return false;
}
