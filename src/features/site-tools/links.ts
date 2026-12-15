// Links in the tools row of the footer. Each tool adds one line.
export interface ToolLink { hash: string; en: string; ar: string }

export const toolLinks: ToolLink[] = [
  { hash: '#/comfort', en: 'Comfort settings', ar: 'إعدادات الراحة' },
  { hash: '#/offline', en: 'Use offline', ar: 'الاستخدام دون إنترنت' },
  { hash: '#/privacy', en: 'Your data', ar: 'بياناتك' },
  { hash: '#/send', en: 'Send a bouquet', ar: 'أرسلي باقة' },
  { hash: '#/subscription', en: 'Flower subscription', ar: 'اشتراك الزهور' },
  { hash: '#/recap', en: 'Your year in bloom', ar: 'عامك بالزهور' },
  { hash: '#/sessions', en: 'Flower classes', ar: 'دروس الزهور' },
  { hash: '#/manage', en: 'My session booking', ar: 'حجز الجلسة' },
  { hash: '#/desk', en: 'Team sign-in', ar: 'دخول الفريق' },
];
