import { newSession } from '../../api/src/auth';
import type { Store } from '../../api/src/store';
import { client, NOW } from './stores';

export const amman = (day: string, time: string) => new Date(`${day}T${time}:00+03:00`);

/** Calls the API as a signed-in staff member. */
export async function desk(store: Store, now = NOW, name = 'Sara') {
  const call = client(store, now);
  const token = await newSession(call.ctx, name);
  return Object.assign((method: string, address: string, body: Record<string, unknown> = {}) => call(method, address, body, token), { ctx: call.ctx, guest: call });
}
