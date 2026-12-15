import type { Lang } from '../../types';
import type { Card } from '../../../api/src/routes/cards';
import { itemById } from '../../../api/src/rules';
import type { Booking } from '../../../api/src/store';
import { h } from '../sessions/dom';
import { errorText } from '../sessions/errors';
import { dayLong, fill, isolate, price } from '../sessions/format';
import { SHOW, staffApi } from '../staff-desk/session';
import type { en } from './strings';

export function init(panel: HTMLElement) {
  const lang = panel.dataset.lang as Lang;
  const s = JSON.parse(panel.dataset.copy ?? '{}') as typeof en;
  const el = <T extends HTMLElement>(n: string) => panel.querySelector<T>(`[data-gc-${n}]`)!;
  const [status, all, one, form, noteForm] = [el('status'), el('all'), el('one'), el<HTMLFormElement>('form'), el<HTMLFormElement>('noteform')];
  const note = noteForm.elements.namedItem('note') as HTMLTextAreaElement;
  const item = (id: string) => itemById(id)?.name[lang] ?? id;
  let phone = '';

  async function search() {
    one.hidden = true;
    all.hidden = false;
    const q = String(new FormData(form).get('q') ?? '');
    const r = await staffApi<{ guests: Card[]; total: number }>('GET', `/staff/guests?q=${encodeURIComponent(q)}`);
    if (!r.ok) { status.textContent = errorText(r.code, lang); return; }
    const { guests, total } = r.data;
    status.textContent = !total ? s.none : fill(total > guests.length ? s.shown : s.found, { n: total, m: guests.length });
    el('list').replaceChildren(...guests.map((g) => h('li', {}, h('button', { type: 'button', 'data-phone': g.phone, 'aria-label': fill(s.open, { name: g.name }), click: () => open(g.phone) },
      h('strong', {}, g.name), h('span', {}, isolate(g.phone)), h('span', {}, `${s.visits}: ${g.visits} · ${s.missed}: ${g.missed}`)))));
  }
  async function open(number: string) {
    const r = await staffApi<{ guest: Card; bookings: Booking[]; note: string; by: string }>('GET', `/staff/guest?phone=${encodeURIComponent(number)}`);
    if (!r.ok) { status.textContent = errorText(r.code, lang); return; }
    const { guest: g, bookings, by } = r.data;
    phone = g.phone;
    status.textContent = '';
    all.hidden = true;
    one.hidden = false;
    el('name').replaceChildren(g.name, ' · ', isolate(g.phone));
    const day = (d: string) => (d ? dayLong(d, lang) : s.nothing);
    const facts: [string, string][] = [[s.visits, String(g.visits)], [s.missed, String(g.missed)], [s.cancelled, String(g.cancelled)], [s.spent, g.fils ? price(g.fils, lang) : '0'],
      [s.favourite, g.favourite ? item(g.favourite) : s.nothing], [s.last, day(g.last)], [s.next, day(g.next)]];
    el('facts').replaceChildren(...facts.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    note.value = r.data.note;
    el('by').textContent = by ? fill(s.by, { name: by }) : '';
    el('history').replaceChildren(...bookings.map((b) => h('li', {}, `${dayLong(b.day, lang)} ${isolate(b.time)} · ${item(b.item)} · ${s[`st_${b.status}`]}`)));
    el('name').focus();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); search(); });
  noteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = await staffApi<{ note: string; by_whom: string }>('POST', '/staff/guest/note', { phone, note: note.value });
    status.textContent = r.ok ? s.saved : errorText(r.code, lang);
    if (!r.ok) return;
    note.value = r.data.note;
    el('by').textContent = fill(s.by, { name: r.data.by_whom });
  });
  el('back').addEventListener('click', async () => { const was = phone; await search(); panel.querySelector<HTMLElement>(`[data-phone="${was}"]`)?.focus(); });
  panel.addEventListener(SHOW, search);
}
