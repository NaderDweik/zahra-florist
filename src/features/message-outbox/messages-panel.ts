import type { Lang } from '../../types';
import type { Message } from '../../../api/src/messages';
import { h } from '../sessions/dom';
import { errorText } from '../sessions/errors';
import { fill, isolate } from '../sessions/format';
import { SHOW, staffApi } from '../staff-desk/session';
import type { en } from './strings';

export function init(panel: HTMLElement) {
  const lang = panel.dataset.lang as Lang;
  const s = JSON.parse(panel.dataset.copy ?? '{}') as typeof en;
  const el = <T extends HTMLElement>(n: string) => panel.querySelector<T>(`[data-mo-${n}]`)!;
  const [status, list, prepare] = [el('status'), el('list'), el<HTMLButtonElement>('prepare')];
  const look = 'db-acts';

  const draw = (messages: Message[]) => {
    el('empty').hidden = messages.length > 0;
    list.replaceChildren(...messages.map((m) => {
      const phone = isolate(m.phone);
      const copy = h('button', { type: 'button', 'aria-label': fill(s.copyFor, { name: phone }), click: async () => {
        try { await navigator.clipboard.writeText(m.body); status.textContent = fill(s.copied, { name: phone }); } catch { getSelection()?.selectAllChildren(text); }
      } }, s.copy);
      const sent = h('button', { type: 'button', 'aria-label': fill(s.sentFor, { name: phone }), click: async () => {
        const r = await staffApi('POST', '/staff/messages/sent', { code: m.booking, kind: m.kind, day: m.day, time: m.time });
        await load();
        status.textContent = r.ok ? s.marked : errorText(r.code, lang);
        panel.querySelector<HTMLElement>('h2')?.focus();
      } }, s.sent);
      const text = h('blockquote', { lang: m.lang, dir: m.lang === 'ar' ? 'rtl' : 'ltr' },
        ...m.body.split(m.booking).flatMap((part, i) => (i ? [h('bdi', { class: 'mo-code' }, m.booking), part] : [part])));
      return h('li', {}, h('p', {}, h('strong', {}, s[m.kind]), ' · ', phone), text, h('div', { class: look }, copy, sent));
    }));
  };
  async function load() {
    const r = await staffApi<{ messages: Message[] }>('GET', '/staff/messages');
    if (r.ok) draw(r.data.messages); else status.textContent = errorText(r.code, lang);
  }
  prepare.addEventListener('click', async () => {
    const r = await staffApi<{ added: number; messages: Message[] }>('POST', '/staff/messages/prepare');
    if (r.ok) draw(r.data.messages);
    status.textContent = r.ok ? fill(s.added, { n: r.data.added, all: r.data.messages.length }) : errorText(r.code, lang);
  });
  panel.addEventListener(SHOW, () => { status.textContent = ''; load(); });
}
