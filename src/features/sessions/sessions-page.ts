import type { Lang } from '../../types';
import type { OpenDay } from '../../../api/src/rules';
import { itemById } from '../../../api/src/rules';
import { api } from '../api-client/client';
import { h } from './dom';
import { errorText } from './errors';
import { dayLong, dayShort, fill, isolate, places, price } from './format';
import type { en } from './strings';

/** What is picked now. `left` is 0 when the time is full. */
export interface Choice { item: string; day: string; time: string; left: number }
export const CHOICE = 'se:choice';
export const RELOAD = 'se:reload';

export function init(root: HTMLElement) {
  const lang = root.dataset.lang as Lang;
  const s = JSON.parse(root.dataset.copy ?? '{}') as typeof en;
  const el = (n: string) => root.querySelector<HTMLElement>(`[data-ses-${n}]`)!;
  const [daysBox, timesBox, choiceBox, status] = [el('days'), el('times'), el('choice'), el('status')];
  let days: OpenDay[] = [];
  let seats = 1;
  let day = '';
  let time = '';
  let run = 0;
  const item = () => root.querySelector<HTMLInputElement>('[name=se-item]:checked')!.value;
  const free = (d: OpenDay) => d.times.reduce((n, t) => n + t.left, 0);

  const announce = () => {
    const t = days.find((d) => d.day === day)?.times.find((x) => x.time === time);
    const it = itemById(item());
    const choice: Choice | null = t && it ? { item: it.id, day, time, left: t.left } : null;
    choiceBox.textContent = choice && it
      ? `${it.name[lang]}: ${dayLong(day, lang)}${lang === 'ar' ? '،' : ','} ${isolate(time)}. ${fill(s.minutes, { n: it.minutes })} · ${price(it.fils, lang)} · ${places(choice.left, lang)}`
      : s.none;
    root.dispatchEvent(new CustomEvent(CHOICE, { detail: choice }));
  };
  const drawTimes = () => {
    const d = days.find((x) => x.day === day);
    timesBox.replaceChildren(...(d?.times ?? []).map((t) => h('label', { class: 'se-time' },
      h('input', { type: 'radio', name: 'se-time', value: t.time, disabled: t.left === 0, checked: t.time === time, change: () => { time = t.time; announce(); } }),
      h('b', { dir: 'ltr' }, t.time), h('span', {}, places(t.left, lang)))));
    if (!d?.times.length) timesBox.append(h('p', {}, s.noTimes));
    announce();
  };
  const drawDays = () => {
    daysBox.replaceChildren(...days.map((d) => {
      const n = dayShort(d.day, lang);
      const open = d.times.length > 0;
      const part = open ? Math.round((free(d) / (d.times.length * seats)) * 100) : 0;
      return h('label', { class: 'se-day', style: `--free:${part}%` },
        h('input', { type: 'radio', name: 'se-day', value: d.day, disabled: !open, checked: d.day === day, 'aria-label': `${dayLong(d.day, lang)}: ${open ? places(free(d), lang) : s.closed}`, change: () => { day = d.day; time = ''; drawTimes(); } }),
        h('span', {}, n.week), h('b', {}, n.num), h('span', {}, open ? n.month : s.closed), open && h('i', { 'aria-hidden': 'true' }));
    }));
  };
  async function load() {
    const mine = ++run;
    const r = await api<{ places: number; days: OpenDay[] }>('GET', `/sessions/free?item=${encodeURIComponent(item())}`);
    if (mine !== run) return; // a later choice is on its way
    status.textContent = r.ok ? '' : errorText(r.code, lang);
    days = r.ok ? r.data.days : [];
    seats = r.ok ? r.data.places : 1;
    if (!days.some((d) => d.day === day && d.times.length)) day = (days.find((d) => free(d) > 0) ?? days.find((d) => d.times.length))?.day ?? '';
    if (!days.find((d) => d.day === day)?.times.some((t) => t.time === time && t.left > 0)) time = '';
    drawDays();
    drawTimes();
  }
  root.querySelectorAll('[name=se-item]').forEach((i) => i.addEventListener('change', load));
  root.addEventListener(RELOAD, (e) => { if ((e as CustomEvent).detail === 'clear') time = ''; load(); });
  const open = () => { if (/^#\/sessions\b/.test(location.hash)) load(); };
  window.addEventListener('hashchange', open);
  open();
}
