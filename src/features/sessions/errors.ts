import type { Lang } from '../../types';
const en: Record<string, string> = {
  storage: 'This browser did not allow saving. Please check its privacy settings.',
  network: 'There is no connection. Please try again in a moment.',
  server: 'Something went wrong. Please try again.',
  item: 'This session is no longer offered.',
};
const ar: Record<string, string> = {
  storage: 'لم يسمح هذا المتصفح بالحفظ. يُرجى مراجعة إعدادات الخصوصية فيه.',
  network: 'لا يوجد اتصال. يُرجى المحاولة بعد قليل.',
  server: 'حدث خطأ ما. يُرجى المحاولة مرة أخرى.',
  item: 'هذه الجلسة لم تعد متاحة.',
};
export const errorText = (code: string, lang: Lang) => { const m = lang === 'ar' ? ar : en; return m[code] ?? m.server; };
