import type { Lang } from '../../types';
import { percent, type Bar, type Report } from '../../../api/src/report';
import { itemById } from '../../../api/src/rules';
import { h } from '../sessions/dom';
import { errorText } from '../sessions/errors';
import { dayLong, fill, isolate, price } from '../sessions/format';
import { SHOW, staffApi } from '../staff-desk/session';
import type { en } from './strings';

export function init(panel: HTMLElement) {
  const lang = panel.dataset.lang as Lang;
  const s = JSON.parse(panel.dataset.copy ?? '{}') as typeof en;
  const el = <T extends HTMLElement>(n: string) => panel.querySelector<T>(`[data-dr-${n}]`)!;
  const [days, status, charts] = [el<HTMLSelectElement>('days'), el('status'), el('charts')];
  const dayName = (n: string) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO' : 'en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, 0, 3 + Number(n)))); // 3 January 2027 is a Sunday
  const compare = (now: number, before: number | undefined) => (before === undefined ? '' : now === before ? s.same : fill(now > before ? s.more : s.less, { n: Math.abs(now - before) }));

  const chart = (title: string, bars: Bar[], name: (key: string) => string) => h('section', {}, h('h3', {}, title), h('ul', { class: 'dr-bars' }, ...bars.map((b) => {
    const p = percent(b.guests, b.places);
    return h('li', {}, h('span', {}, h('strong', {}, name(b.key)), h('small', {}, fill(s.bar, { guests: b.guests, places: b.places, p }))), h('i', { style: `--p:${Math.min(p, 100)}%`, 'aria-hidden': 'true' }));
  })));
  async function load() {
    const r = await staffApi<{ from: string; to: string; now: Report; before: Report | null }>('GET', `/staff/report?days=${days.value}`);
    if (!r.ok) { status.textContent = errorText(r.code, lang); return; }
    const { now, before, from, to } = r.data;
    status.textContent = now.places ? fill(s.span, { from: dayLong(from, lang), to: dayLong(to, lang) }) : s.empty;
    const tiles: [string, string, string][] = [
      [s.guests, String(now.guests), compare(now.guests, before?.guests)], [s.filled, `${percent(now.guests, now.places)}%`, ''],
      [s.missed, `${percent(now.missed, now.finished)}%`, ''], [s.income, now.fils ? price(now.fils, lang) : '0', ''],
    ];
    el('tiles').replaceChildren(...tiles.map(([k, v, c]) => h('div', {}, h('dt', {}, k), h('dd', {}, v, c ? h('small', {}, c) : null))));
    const quiet = [...now.times].filter((b) => b.places).sort((a, b) => a.guests / a.places - b.guests / b.places)[0];
    el('insight').textContent = quiet && now.times.length > 1 ? fill(s.insight, { time: isolate(quiet.key), p: percent(quiet.guests, quiet.places) }) : '';
    charts.replaceChildren(chart(s.items, now.items, (k) => itemById(k)?.name[lang] ?? k), chart(s.weekdays, now.weekdays, dayName), chart(s.times, now.times, isolate));
  }
  days.addEventListener('change', load);
  el('file').addEventListener('click', async () => {
    const r = await staffApi<{ name: string; text: string }>('GET', `/staff/report/file?days=${days.value}`);
    if (!r.ok) { status.textContent = errorText(r.code, lang); return; }
    const url = URL.createObjectURL(new Blob([r.data.text], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: r.data.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  panel.addEventListener(SHOW, load);
}
