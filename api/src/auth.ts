// Staff sign-in: one passcode, kept only as a slow salted hash, and sessions that expire by themselves.
import type { Ctx } from './http';
import { base64url, same, sign } from './sign';

const ROUNDS = 100_000; // the most a Worker allows
export const SESSION_HOURS = 8;
const derive = async (passcode: string, salt: string, rounds: number) => {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(passcode), 'PBKDF2', false, ['deriveBits']);
  return base64url(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: rounds }, key, 256));
};
export async function hashPasscode(passcode: string, salt = base64url(crypto.getRandomValues(new Uint8Array(16)))): Promise<string> {
  return `${ROUNDS}.${salt}.${await derive(passcode, salt, ROUNDS)}`;
}
export async function checkPasscode(passcode: string, stored: string): Promise<boolean> {
  const [rounds, salt, hash] = stored.split('.');
  if (!hash || !(Number(rounds) > 0)) return false;
  return same(await derive(passcode, salt, Number(rounds)), hash);
}
export async function newSession({ secret, now }: Ctx, name: string): Promise<string> {
  const text = base64url(new TextEncoder().encode(JSON.stringify({ name, until: now.getTime() + SESSION_HOURS * 3600e3 })));
  return `${text}.${await sign(secret, `staff:${text}`)}`;
}
/** The staff member's name, or '' when the session is missing, changed or over. */
export async function staffName({ secret, now }: Ctx, token: string): Promise<string> {
  const [text, sig] = token.split('.');
  if (!text || !sig || !same(sig, await sign(secret, `staff:${text}`))) return '';
  try {
    const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0)))) as { name: string; until: number };
    return s.until > now.getTime() ? s.name : '';
  } catch { return ''; }
}
