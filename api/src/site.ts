// What can be booked here, when, for how many people and for how much.
export interface Item {
  id: string;
  name: { en: string; ar: string };
  about: { en: string; ar: string };
  minutes: number;
  /** people per session */
  places: number;
  /** price for one person, in fils (1000 fils = 1 JOD) */
  fils: number;
  /** 0 is Sunday */
  weekdays: number[];
  /** start times in Amman, HH:MM */
  times: string[];
}
export interface Site {
  /** first letters of every booking code */
  code: string;
  /** where the demo keeps its data in the browser */
  store: string;
  name: { en: string; ar: string };
  desk: { en: string; ar: string };
  items: Item[];
}
export const site: Site = {
  code: 'ZF',
  store: 'zahra-florist:api:',
  name: { en: 'Zahra Flowers', ar: 'زهرة للورد' },
  desk: { en: 'Studio desk', ar: 'مكتب المشغل' },
  items: [
    {
      id: 'hand-tied',
      name: { en: 'Hand-tied bouquet', ar: 'باقة يدوية' },
      about: { en: 'Learn the spiral, choose your own stems and wrap it well.', ar: 'تعلّم اللفّة الحلزونية واختيار السيقان وتغليف الباقة.' },
      minutes: 75,
      places: 8,
      fils: 18000,
      weekdays: [1, 3, 6],
      times: ['11:00', '17:00'],
    },
    {
      id: 'centrepiece',
      name: { en: 'Table centrepiece', ar: 'زينة الطاولة' },
      about: { en: 'A low arrangement for dinner, made without floral foam.', ar: 'تنسيق منخفض لطاولة العشاء من دون إسفنج الزهور.' },
      minutes: 60,
      places: 6,
      fils: 15000,
      weekdays: [0, 2, 4],
      times: ['18:00'],
    },
    {
      id: 'little-garden',
      name: { en: 'Little garden', ar: 'الحديقة الصغيرة' },
      about: { en: 'Children aged 5 to 10 plant a pot and learn when to water it.', ar: 'للأطفال من 5 إلى 10 سنوات: زراعة أصيص ومعرفة وقت السقاية.' },
      minutes: 45,
      places: 10,
      fils: 7000,
      weekdays: [6],
      times: ['10:00', '12:30'],
    },
  ],
};
