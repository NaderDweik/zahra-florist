import { fail, ok, text, type Route } from '../http';
import { codeOf } from '../input';
import { prepareReminders, unsent } from '../messages';

export const messages: Route[] = [
  { method: 'GET', path: '/staff/messages', staff: true, run: async (_req, ctx) => ok({ messages: await unsent(ctx) }) },
  {
    method: 'POST',
    path: '/staff/messages/prepare',
    staff: true,
    run: async (_req, ctx) => ok({ added: await prepareReminders(ctx), messages: await unsent(ctx) }),
  },
  {
    method: 'POST',
    path: '/staff/messages/sent',
    staff: true,
    run: async ({ body }, { store, now }) => {
      const key = { booking: codeOf(text(body.code)), kind: text(body.kind), day: text(body.day), time: text(body.time) };
      return (await store.update('outbox', { ...key, sent: '' }, { sent: now.toISOString() })) ? ok(key) : fail(409, 'changed', 'This message was already marked as sent.');
    },
  },
];
