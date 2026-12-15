import type { Lang } from '../../types';
import { itemById } from '../../../api/src/rules';
import { api } from '../api-client/client';
import { h } from '../sessions/dom';
import { errorText } from '../sessions/errors';
import { fill, isolate, price } from '../sessions/format';
import { session, setSession, SHOW, SIGNED_OUT, staffApi, type Session } from './session';
import type { en } from './strings';

interface Today { guests: number; fils: number; open: number; next: string; times: { item: string; time: string; places: number; booked: number }[] }

/** A plain table that scrolls on its own when the screen is narrow. */
export const table = (label: string, head: string[], rows: (Node | string)[][]) => h('div', { class: 'dk-scroll', tabindex: '0', role: 'region', 'aria-label': label },
  h('table', { class: 'dk-table' }, h('thead', {}, h('tr', {}, ...head.map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', {}, ...rows.map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c)))))));

export function init(root: HTMLElement) {
  const lang = root.dataset.lang as Lang;
  const s = JSON.parse(root.dataset.copy ?? '{}') as typeof en;
  const el = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-dk-${n}]`)!;
  const [status, form, inside, nav, enter] = [el('status'), el<HTMLFormElement>('form'), el('in'), el('nav'), el<HTMLButtonElement>('enter')];
  const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
  let open = panels[0];

  const showPanel = (p: HTMLElement) => {
    open = p;
    panels.forEach((x) => { x.hidden = x !== p; });
    nav.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(panels[i] === p)));
    p.dispatchEvent(new CustomEvent(SHOW));
  };
  nav.append(...panels.map((p) => h('button', { type: 'button', 'aria-pressed': 'false', click: () => showPanel(p) }, p.querySelector('h2')?.textContent ?? '')));

  const draw = () => {
    const who = session();
    form.hidden = !!who;
    inside.hidden = !who;
    if (who) {
      el('hello').textContent = fill(s.hello, { name: who.name });
      showPanel(open);
    }
  };
  async function today() {
    const r = await staffApi<Today>('GET', '/staff/today');
    if (!r.ok) { if (r.code !== 'signin') status.textContent = errorText(r.code, lang); return; }
    const t = r.data;
    const tiles: [string, string][] = [[s.guests, String(t.guests)], [s.income, t.fils ? price(t.fils, lang) : '0'], [s.free, String(t.open)], [s.next, t.next ? isolate(t.next) : s.noNext]];
    el('tiles').replaceChildren(...tiles.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    el('list').replaceChildren(t.times.length
      ? table(s.list, [s.time, s.what, s.booked], t.times.map((x) => [isolate(x.time), itemById(x.item)?.name[lang] ?? x.item, fill(s.of, { n: x.booked, all: x.places })]))
      : h('p', {}, s.nothing));
  }
  panels[0].addEventListener(SHOW, today);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (enter.disabled) return;
    const f = new FormData(form);
    enter.disabled = true;
    enter.textContent = s.entering;
    const r = await api<Session>('POST', '/staff/sign-in', { name: f.get('name'), passcode: f.get('passcode') });
    enter.disabled = false;
    enter.textContent = s.enter;
    status.textContent = r.ok ? '' : errorText(r.code, lang);
    if (!r.ok) { (form.elements.namedItem(r.code === 'name' ? 'name' : 'passcode') as HTMLInputElement).focus(); return; }
    setSession(r.data);
    form.reset();
    draw();
    root.querySelector<HTMLElement>('h1')?.focus();
  });
  el('leave').addEventListener('click', () => { setSession(null); status.textContent = ''; draw(); form.querySelector('input')?.focus(); });
  document.addEventListener(SIGNED_OUT, () => { status.textContent = s.over; draw(); });
  const start = () => { if (/^#\/desk\b/.test(location.hash)) draw(); };
  window.addEventListener('hashchange', start);
  start();
}
