import type { Lang } from '../../types';
import { steps, tooEarly } from '../../../api/src/routes/board';
import { addDays, itemById, localNow } from '../../../api/src/rules';
import type { Booking, Status } from '../../../api/src/store';
import { h } from '../sessions/dom';
import { errorText } from '../sessions/errors';
import { fill, isolate } from '../sessions/format';
import { SHOW, staffApi } from '../staff-desk/session';
import type { en } from './strings';

export function init(panel: HTMLElement) {
  const lang = panel.dataset.lang as Lang;
  const s = JSON.parse(panel.dataset.copy ?? '{}') as typeof en;
  const day = panel.querySelector<HTMLInputElement>('[data-dbd-day]')!;
  const [status, list] = ['status', 'list'].map((n) => panel.querySelector<HTMLElement>(`[data-dbd-${n}]`)!);
  const label = (from: Status, to: Status) => ({ arrived: from === 'done' ? s.backArrived : s.toArrived, done: s.toDone, noshow: s.toNoshow, cancelled: s.toCancelled, booked: s.toBooked })[to];

  async function set(b: Booking, to: Status) {
    const r = await staffApi('POST', '/staff/status', { code: b.code, from: b.status, to });
    await load();
    status.textContent = r.ok ? fill(s.saved, { name: b.name, status: s[to] }) : errorText(r.code, lang);
    // the list is drawn again, so give the keyboard its place back
    (list.querySelector<HTMLElement>(`[data-code="${b.code}"] button`) ?? panel.querySelector<HTMLElement>('h2'))?.focus();
  }
  const action = (b: Booking, to: Status) => {
    const text = label(b.status, to);
    let sure = to !== 'cancelled';
    const button = h('button', { type: 'button', 'aria-label': fill(s.about, { action: text, name: b.name, time: isolate(b.time) }) }, text);
    button.addEventListener('click', () => {
      if (sure) { set(b, to); return; }
      sure = true;
      button.textContent = s.sure;
      button.removeAttribute('aria-label');
    });
    button.addEventListener('blur', () => { if (to === 'cancelled' && sure) { sure = false; button.textContent = text; } });
    return button;
  };
  const guest = (b: Booking) => h('li', { class: 'db-guest', 'data-state': b.status, 'data-code': b.code },
    h('p', {}, h('strong', {}, b.name), ` · ${s[b.status]}`, h('br'), isolate(b.phone), ' · ', isolate(b.code), b.note ? h('br') : null, b.note || null),
    h('div', { class: 'db-acts' }, ...steps[b.status].filter((to) => !tooEarly(b, to, new Date())).map((to) => action(b, to))));

  async function load() {
    const r = await staffApi<{ day: string; bookings: Booking[] }>('GET', `/staff/day?day=${encodeURIComponent(day.value)}`);
    if (!r.ok) { status.textContent = errorText(r.code, lang); return; }
    status.textContent = '';
    const groups = new Map<string, Booking[]>();
    for (const b of r.data.bookings) groups.set(`${b.time}|${b.item}`, [...(groups.get(`${b.time}|${b.item}`) ?? []), b]);
    list.replaceChildren(...[...groups].map(([key, all]) => {
      const [time, id] = key.split('|');
      const item = itemById(id);
      return h('section', { class: 'db-group' },
        h('h3', {}, isolate(time), h('span', {}, item?.name[lang] ?? id), h('small', {}, fill(s.count, { n: all.filter((b) => b.seat !== null).length, all: item?.places ?? '?' }))),
        h('ul', { class: 'db-guests' }, ...all.map(guest)));
    }));
    if (!groups.size) list.append(h('p', {}, s.empty));
  }
  day.value = localNow(new Date()).day;
  day.addEventListener('change', () => { if (day.value) load(); });
  panel.querySelectorAll<HTMLElement>('[data-dbd-step]').forEach((b) => b.addEventListener('click', () => { day.value = addDays(day.value || localNow(new Date()).day, Number(b.dataset.dbdStep)); load(); }));
  panel.addEventListener(SHOW, load);
}
