import type { Lang } from '../../types';
import { itemById } from '../../../api/src/rules';
import { api } from '../api-client/client';
import { errorText } from '../sessions/errors';
import { dayLong, fill, isolate } from '../sessions/format';
import { CHOICE, RELOAD, type Choice } from '../sessions/sessions-page';
import { remember } from '../manage-booking/mine';
import type { en } from './strings';

interface Booked { key: string; booking: { code: string; item: string; day: string; time: string; fils: number } }

export function init(box: HTMLElement, page: HTMLElement) {
  const lang = box.dataset.lang as Lang;
  const s = JSON.parse(box.dataset.copy ?? '{}') as typeof en;
  const el = <T extends HTMLElement>(n: string) => box.querySelector<T>(`[data-bk-${n}]`)!;
  const [pick, form, done, error, send] = [el('pick'), el<HTMLFormElement>('form'), el('done'), el('error'), el<HTMLButtonElement>('send')];
  let choice: Choice | null = null;
  let finished = false;
  const show = () => {
    done.hidden = !finished;
    form.hidden = finished || !choice;
    pick.hidden = finished || !!choice;
  };
  page.addEventListener(CHOICE, (e) => {
    choice = (e as CustomEvent<Choice | null>).detail;
    if (choice) finished = false; // a new time starts a new booking
    error.textContent = '';
    show();
  });
  const refuse = (code: string) => {
    error.textContent = errorText(code, lang);
    for (const n of ['name', 'phone']) {
      const input = form.elements.namedItem(n) as HTMLInputElement;
      const bad = code === n;
      input.toggleAttribute('aria-invalid', bad);
      if (bad) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
    }
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!choice || send.disabled) return;
    send.disabled = true;
    send.textContent = s.sending;
    const f = new FormData(form);
    const r = await api<Booked>('POST', '/bookings', { item: choice.item, day: choice.day, time: choice.time, name: f.get('name'), phone: f.get('phone'), note: f.get('note'), lang });
    send.disabled = false;
    send.textContent = s.send;
    if (!r.ok) {
      refuse(r.code);
      if (r.code === 'full' || r.code === 'closed') page.dispatchEvent(new CustomEvent(RELOAD));
      return;
    }
    const b = r.data.booking;
    remember({ code: b.code, key: r.data.key });
    el('what').textContent = fill(s.done, { what: itemById(b.item)?.name[lang] ?? b.item, day: dayLong(b.day, lang), time: isolate(b.time) });
    el('code').textContent = b.code;
    el('keep').textContent = b.fils ? s.keep : s.keepFree;
    refuse('');
    error.textContent = '';
    form.reset();
    page.querySelectorAll<HTMLInputElement>('[name=se-time]').forEach((i) => { i.checked = false; });
    choice = null;
    finished = true;
    page.dispatchEvent(new CustomEvent(RELOAD, { detail: 'clear' }));
    show();
    el('title').focus();
  });
  el('again').addEventListener('click', () => { finished = false; show(); page.querySelector<HTMLElement>('[name=se-day]:checked')?.focus(); });
  show();
}
