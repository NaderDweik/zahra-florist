// The signed-in staff session on this tab, and calls made with it. Panels of the desk use only this file.
import { site } from '../../../api/src/site';
import { api, type Answer } from '../api-client/client';

const KEY = `${site.store}staff`;
/** Sent to a panel when it comes into view. */
export const SHOW = 'desk:show';
export const SIGNED_OUT = 'desk:out';
export interface Session { token: string; name: string }

export function session(): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null;
    return s && typeof s.token === 'string' && typeof s.name === 'string' ? s : null;
  } catch { return null; }
}
export function setSession(s: Session | null) {
  try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY); } catch { /* signed in until the page closes is not possible here */ }
}
export async function staffApi<T>(method: 'GET' | 'POST', address: string, body: Record<string, unknown> = {}): Promise<Answer<T>> {
  const r = await api<T>(method, address, body, session()?.token ?? '');
  if (!r.ok && r.code === 'signin') {
    setSession(null);
    document.dispatchEvent(new CustomEvent(SIGNED_OUT));
  }
  return r;
}
