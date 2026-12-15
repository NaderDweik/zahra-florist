// The whole API as one function: a request in, an answer out.
import { fail, type Ctx, type Req, type Res, type Route } from './http';
import { bookingRoutes } from './routes/bookings';
import { manage } from './routes/manage';
import { sessions } from './routes/sessions';

export const routes: Route[] = [
  ...sessions,
  ...bookingRoutes,
  ...manage,
];

export async function handle(req: Req, ctx: Ctx): Promise<Res> {
  const here = routes.filter((r) => r.path === req.path);
  if (!here.length) return fail(404, 'path', 'There is nothing at this address.');
  const route = here.find((r) => r.method === req.method);
  if (!route) return fail(405, 'method', 'This address does not accept this method.');
  const res = await route.run(req, ctx);
  return res;
}
