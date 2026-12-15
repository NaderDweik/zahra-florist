// Signatures for links and sessions, with the Web Crypto that Workers, browsers and Node all have.
const bytes = new TextEncoder();
export const base64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function sign(secret: string, text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return base64url(await crypto.subtle.sign('HMAC', key, bytes.encode(text)));
}
/** Compares without stopping early, so timing tells nothing about where two values differ. */
export function same(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return diff === 0;
}
/** The key that opens one booking. Nobody can work it out from the code alone. */
export const bookingKey = async (secret: string, code: string) => (await sign(secret, `booking:${code}`)).slice(0, 24);
