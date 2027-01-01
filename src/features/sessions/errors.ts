import type { Lang } from '../../types';
const en: Record<string, string> = {
  storage: 'This browser did not allow saving. Please check its privacy settings.',
  network: 'There is no connection. Please try again in a moment.',
  server: 'Something went wrong. Please try again.',
  item: 'This session is no longer offered.',
  name: 'Please write your name.',
  phone: 'This phone number does not look right. A Jordanian mobile starts with 07.',
  closed: 'This time can no longer be booked. Please pick another.',
  full: 'Someone just took the last place. Please pick another time.',
  twice: 'This phone number already has a place at this time.',
  slow: 'That was a lot of attempts. Please wait a while and try again.',
};
const ar: Record<string, string> = {
  storage: 'لم يسمح هذا المتصفح بالحفظ. يُرجى مراجعة إعدادات الخصوصية فيه.',
  network: 'لا يوجد اتصال. يُرجى المحاولة بعد قليل.',
  server: 'حدث خطأ ما. يُرجى المحاولة مرة أخرى.',
  item: 'هذه الجلسة لم تعد متاحة.',
  name: 'يُرجى كتابة الاسم.',
  phone: 'رقم الهاتف غير صحيح. يبدأ رقم الموبايل الأردني بـ \u206607\u2069.',
  closed: 'لم يعد حجز هذا الوقت ممكناً. يُرجى اختيار وقت آخر.',
  full: 'حُجز المكان الأخير قبل لحظات. يُرجى اختيار وقت آخر.',
  twice: 'لهذا الرقم مكان محجوز في الوقت نفسه.',
  slow: 'محاولات كثيرة في وقت قصير. يُرجى الانتظار قليلاً ثم المحاولة.',
};
export const errorText = (code: string, lang: Lang) => { const m = lang === 'ar' ? ar : en; return m[code] ?? m.server; };
