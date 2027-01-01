// Cleaning what people type before anything is saved.
import { site } from './site';

const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // nothing that looks like something else
export const newCode = () => `${site.code}-${Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => LETTERS[n % LETTERS.length]).join('')}`;

export const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
/** A phone number as +962..., or '' when it cannot be one. Local mobiles may be typed as 07... */
export function phoneOf(typed: string): string {
  let s = latin(typed).replace(/[\s().⁦-⁩-]/g, '').replace(/^00/, '+');
  if (/^07\d{8}$/.test(s)) s = `+962${s.slice(1)}`;
  if (s.startsWith('+962')) return /^\+9627[789]\d{7}$/.test(s) ? s : '';
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : '';
}
/** One line of plain text with a sensible length. */
export const lineOf = (typed: string, max: number) => typed.replace(/[\p{Cc}‪-‮⁦-⁩]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const codeOf = (typed: string) => latin(typed).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
