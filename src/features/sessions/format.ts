import type { Lang } from '../../types';

/** Keeps a code, phone number or time in one piece inside Arabic text. */
export const isolate = (s: string) => `⁦${s}⁩`;
const loc = (lang: Lang) => (lang === 'ar' ? 'ar-JO-u-nu-latn-ca-gregory' : 'en-GB');
const date = (day: string) => new Date(`${day}T12:00:00Z`);
export const dayLong = (day: string, lang: Lang) => new Intl.DateTimeFormat(loc(lang), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(date(day));
export const dayShort = (day: string, lang: Lang) => ({
  week: new Intl.DateTimeFormat(loc(lang), { weekday: 'short', timeZone: 'UTC' }).format(date(day)),
  num: String(Number(day.slice(8))),
  month: new Intl.DateTimeFormat(loc(lang), { month: 'short', timeZone: 'UTC' }).format(date(day)),
});
export const price = (fils: number, lang: Lang) => {
  if (!fils) return lang === 'ar' ? 'مجاناً' : 'Free';
  const n = fils % 1000 ? (fils / 1000).toFixed(2) : String(fils / 1000);
  return lang === 'ar' ? `${isolate(n)} د.أ` : `${n} JOD`;
};
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => String(vars[k] ?? m));
/** Arabic counts: one, two, 3 to 10, and the rest each read differently. */
export const places = (n: number, lang: Lang) => {
  if (lang === 'en') return n === 0 ? 'Full' : n === 1 ? '1 place left' : `${n} places left`;
  return n === 0 ? 'مكتمل' : n === 1 ? 'بقي مكان واحد' : n === 2 ? 'بقي مكانان' : n <= 10 ? `بقيت ${n} أماكن` : `بقي ${n} مكاناً`;
};
