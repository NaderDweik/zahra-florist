import type { Lang } from '../../types';
import { itemById, type OpenDay } from '../../../api/src/rules';
import type { Status } from '../../../api/src/store';
import { api, type Answer } from '../api-client/client';
import { h } from '../sessions/dom';
import { errorText } from '../sessions/errors';
import { dayLong, fill, isolate, places } from '../sessions/format';
import { fromLink, linkFor, mine, remember, type Mine } from './mine';
import type { en } from './strings';

interface View { booking: { code: string; item: string; day: string; time: string; status: Status }; canChange: boolean; key?: string; waiting?: boolean; place?: number }

export function init(root: HTMLElement) {
  const lang = root.dataset.lang as Lang;
  const s = JSON.parse(root.dataset.copy ?? '{}') as typeof en;
  const el = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-mg-${n}]`)!;
  const [status, one, cancel] = [el('status'), el('one'), el<HTMLButtonElement>('cancel')];
  const moveForm = el<HTMLFormElement>('moveform');
  const [daySel, timeSel] = ['day', 'time'].map((n) => moveForm.elements.namedItem(n) as HTMLSelectElement);
  let now: (View & Mine) | null = null;
  let days: OpenDay[] = [];
  let sure = false;
  const when = (b: { day: string; time: string }) => fill(s.when, { day: dayLong(b.day, lang), time: isolate(b.time) });

  const drawMine = () => {
    const list = mine();
    el('saved').hidden = !list.length;
    el('mine').replaceChildren(...list.map((m) => h('button', { type: 'button', class: cancel.className, dir: 'ltr', click: () => open(m) }, m.code)));
  };
  const drawTimes = () => {
    const free = days.find((d) => d.day === daySel.value)?.times ?? [];
    timeSel.replaceChildren(...free.map((t) => h('option', { value: t.time }, `${isolate(t.time)} (${places(t.left, lang)})`)));
  };
  async function loadTimes(item: string, b: { day: string; time: string }) {
    const r = await api<{ days: OpenDay[] }>('GET', `/sessions/free?item=${encodeURIComponent(item)}`);
    days = (r.ok ? r.data.days : []).map((d) => ({ ...d, times: d.times.filter((t) => t.left > 0 && !(d.day === b.day && t.time === b.time)) })).filter((d) => d.times.length);
    daySel.replaceChildren(...days.map((d) => h('option', { value: d.day }, dayLong(d.day, lang))));
    drawTimes();
    el('notimes').hidden = days.length > 0;
    el<HTMLButtonElement>('move').disabled = !days.length;
  }
  async function show(r: Answer<View>, key: string, message = '') {
    sure = false;
    cancel.textContent = s.cancel;
    if (!r.ok) {
      status.textContent = errorText(r.code, lang);
      return false;
    }
    const b = r.data.booking;
    now = { ...r.data, code: b.code, key };
    remember({ code: b.code, key });
    drawMine();
    el('what').textContent = itemById(b.item)?.name[lang] ?? b.item;
    el('when').textContent = when(b);
    el('code').textContent = b.code;
    el('state').textContent = r.data.waiting ? fill(s.waiting, { n: r.data.place ?? 1 }) : s[b.status];
    el('leave').hidden = !r.data.waiting;
    cancel.hidden = el('change').hidden = !r.data.canChange;
    one.hidden = false;
    status.textContent = message;
    if (r.data.canChange) await loadTimes(b.item, b);
    return true;
  }
  async function open(m: Mine) {
    one.hidden = true;
    if (await show(await api<View>('POST', '/bookings/open', { ...m }), m.key)) el('what').focus();
  }
  el<HTMLFormElement>('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget as HTMLFormElement);
    one.hidden = true;
    const r = await api<View>('POST', '/bookings/find', { code: f.get('code'), phone: f.get('phone') });
    if (await show(r, r.ok ? (r.data.key ?? '') : '')) el('what').focus();
  });
  daySel.addEventListener('change', drawTimes);
  moveForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!now) return;
    const to = { day: daySel.value, time: timeSel.value };
    const { code, key, booking } = now;
    const r = await api<View>('POST', '/bookings/move', { code, key, ...to });
    if (!(await show(r, key, fill(s.moved, { day: dayLong(to.day, lang), time: isolate(to.time) })))) await loadTimes(booking.item, booking);
  });
  cancel.addEventListener('click', async () => {
    if (!now) return;
    if (!sure) { sure = true; cancel.textContent = s.cancelSure; return; }
    const { code, key } = now;
    await show(await api<View>('POST', '/bookings/cancel', { code, key }), key, s.cancelledNow);
    if (cancel.hidden) el('what').focus();
  });
  el('leave').addEventListener('click', async () => {
    if (!now) return;
    const r = await api('POST', '/waiting/leave', { code: now.code, key: now.key });
    status.textContent = r.ok ? s.left : errorText(r.code, lang);
    one.hidden = r.ok;
    if (r.ok) root.querySelector<HTMLElement>('h1')?.focus();
  });
  cancel.addEventListener('blur', () => { sure = false; cancel.textContent = s.cancel; });
  el('link').addEventListener('click', async () => {
    if (!now) return;
    const link = linkFor(now, location.href);
    try { await navigator.clipboard.writeText(link); status.textContent = s.linkDone; } catch { status.textContent = link; }
  });

  const start = () => {
    if (!/^#\/manage\b/.test(location.hash)) return;
    drawMine();
    const m = fromLink(location.search);
    if (!m) return;
    // take the key out of the address, so it is not shared by accident
    history.replaceState(history.state, '', location.pathname + location.hash);
    open(m);
  };
  window.addEventListener('hashchange', start);
  start();
}
