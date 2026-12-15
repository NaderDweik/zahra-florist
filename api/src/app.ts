// The whole API as one function: a request in, an answer out.
import { record } from './activity';
import { staffName } from './auth';
import { fail, type Ctx, type Req, type Res, type Route } from './http';
import { activity } from './routes/activity';
import { board } from './routes/board';
import { bookingRoutes } from './routes/bookings';
import { cards } from './routes/cards';
import { manage } from './routes/manage';
import { messages } from './routes/messages';
import { reports } from './routes/reports';
import { sessions } from './routes/sessions';
import { staff } from './routes/staff';
import { waiting } from './routes/waiting';

export const routes: Route[] = [
  ...sessions,
  ...bookingRoutes,
  ...manage,
  ...staff,
  ...board,
  ...waiting,
  ...messages,
  ...cards,
  ...activity,
  ...reports,
];

export async function handle(req: Req, ctx: Ctx): Promise<Res> {
  const here = routes.filter((r) => r.path === req.path);
  if (!here.length) return fail(404, 'path', 'There is nothing at this address.');
  const route = here.find((r) => r.method === req.method);
  if (!route) return fail(405, 'method', 'This address does not accept this method.');
  const who = route.staff ? await staffName(ctx, req.token) : '';
  if (route.staff && !who) return fail(401, 'signin', 'Please sign in.');
  const res = await route.run({ ...req, staff: who }, ctx);
  if (route.staff && route.method === 'POST' && res.status < 300) await record(ctx, { ...req, staff: who });
  return res;
}
