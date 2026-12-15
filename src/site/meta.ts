import type { DemoMeta } from '../types';

export const meta: DemoMeta = {
  slug: 'zahra-florist',
  domain: 'zahraflowers.jo',
  name: { en: 'Zahra Flowers', ar: 'زهرة للورد' },
  type: { en: 'Florist with same-day delivery', ar: 'محل ورد مع توصيل في اليوم نفسه' },
  tagline: {
    en: 'Hand-tied bouquets for every occasion, delivered across Amman the same day.',
    ar: 'باقات منسّقة بيدٍ واحدة لكل مناسبة، توصل إلى عمّان في اليوم نفسه.',
  },
  brief: {
    en: 'Orders came in as photos and voice notes on WhatsApp. Customers could not see prices before asking, delivery times were guessed, and gift messages were dictated over the phone and often misspelled.',
    ar: 'كانت الطلبات تصل صوراً ورسائل صوتية على واتساب. الزبونات لا يعرفن الأسعار قبل السؤال، ومواعيد التوصيل تُخمَّن، ورسائل الهدايا تُملى عبر الهاتف فتقع فيها الأخطاء.',
  },
  solution: {
    en: 'A bilingual shop with a live bouquet builder that draws the arrangement as you choose stems, a delivery picker that respects the 2 pm same-day cutoff and each area’s fee, and a gift card with a live preview, all ending in a saved cart and order confirmation.',
    ar: 'متجر ثنائي اللغة فيه منشئ باقات حيّ يرسم التنسيق وأنت تختار الزهور، ومنتقي توصيل يحترم موعد الإغلاق الساعة 2 ظهراً للتوصيل في اليوم نفسه ورسوم كل منطقة، وبطاقة هدية بمعاينة مباشرة، وكل ذلك ينتهي بسلة محفوظة وتأكيد للطلب.',
  },
  features: {
    en: [
      'Bouquet builder with a live layered preview',
      'Occasion shop with filters and sorting',
      'Same-day delivery with a 2 pm cutoff and area fees',
      'Gift card with 160-character limit and live preview',
      'Cart, checkout and order confirmation, saved on the device',
      'Wedding planner: tables, party and budget to a full list',
      'Comfort settings: text size, stronger contrast, a plain font and reduced motion',
      'Installable app that opens without a connection',
      'Privacy centre: see, export, restore or delete everything saved on the device',
      'Digital bouquet: send a bouquet by link, opened petal by petal with a note',
      'Flower subscription: weekly or fortnightly flowers, skips, a pause and what is in season',
      'Year in bloom: a recap card of flowers sent and dates kept, downloadable as a picture',
      'Flower classes: live places for the next two weeks, from the site\'s own API',
    ],
    ar: [
      'منشئ باقات مع معاينة حيّة متعددة الطبقات',
      'متجر المناسبات مع فلاتر وترتيب',
      'توصيل في اليوم نفسه مع إغلاق الساعة 2 ظهراً ورسوم المناطق',
      'بطاقة هدية بحد 160 حرفاً ومعاينة مباشرة',
      'سلة وإتمام طلب وتأكيد، محفوظة على الجهاز',
      'مخطط الأعراس: الطاولات والوصيفات والميزانية إلى قائمة كاملة',
      'إعدادات الراحة: حجم النص وتباين أقوى وخط بسيط وحركة أقل',
      'تطبيق قابل للتثبيت يفتح دون إنترنت',
      'مركز الخصوصية: عرض كل ما حُفظ على الجهاز أو تصديره أو استعادته أو حذفه',
      'باقة رقمية: ترسَل بالرابط وتتفتح بتلة بتلة مع رسالة',
      'اشتراك زهور: كل أسبوع أو أسبوعين، مع تخطٍّ وإيقاف وما هو في موسمه',
      'عامك بالزهور: بطاقة ملخص للزهور المرسلة والمواعيد المحفوظة، تُنزَّل صورةً',
      'دروس الزهور: الأماكن المتبقية مباشرةً لأسبوعين قادمين',
    ],
  },
  views: ['', 'shop', 'build', 'cart', 'checkout', 'order', 'wedding', 'comfort', 'offline', 'privacy', 'send', 'open', 'subscription', 'recap', 'sessions'],
  pages: {
    en: ['Home', 'Occasion shop', 'Bouquet builder', 'Cart', 'Checkout', 'Order', 'Wedding planner', 'Comfort settings', 'Offline app', 'Privacy centre', 'Send a bouquet', 'Open a bouquet', 'Flower subscription', 'Year in bloom', 'Flower classes'],
    ar: ['الرئيسية', 'متجر المناسبات', 'منشئ الباقات', 'السلة', 'إتمام الطلب', 'الطلب', 'مخطط الأعراس', 'إعدادات الراحة', 'التطبيق دون إنترنت', 'مركز الخصوصية', 'أرسلي باقة', 'افتحي باقة', 'اشتراك الزهور', 'عامك بالزهور', 'دروس الزهور'],
  },
  palette: [
    { name: { en: 'Mulberry plum', ar: 'توت بري برقوقي' }, hex: '#6a2a57' },
    { name: { en: 'Leaf green', ar: 'أخضر ورقي' }, hex: '#3f6b43' },
    { name: { en: 'Blush', ar: 'وردي خجول' }, hex: '#f6d5d1' },
    { name: { en: 'Paper', ar: 'ورق' }, hex: '#fdf8f5' },
    { name: { en: 'Ink plum', ar: 'حبر برقوقي' }, hex: '#2a1a26' },
  ],
  fonts: [
    { role: { en: 'Headings', ar: 'العناوين' }, family: 'Playfair Display' },
    { role: { en: 'Body', ar: 'النصوص' }, family: 'Outfit' },
    { role: { en: 'Arabic headings', ar: 'العناوين العربية' }, family: 'Lateef' },
    { role: { en: 'Arabic body', ar: 'النصوص العربية' }, family: 'Noto Sans Arabic' },
  ],
  fontsUrl:
    'https://fonts.googleapis.com/css2?family=Lateef:wght@400;700&family=Noto+Sans+Arabic:wght@400;500;600;700&family=Outfit:wght@300;400;500;600&family=Playfair+Display:ital,wght@0,400;0,500;0,700;1,400;1,500&display=swap',
  themeColor: '#fdf8f5',
};
