# Zahra Flowers API

A Cloudflare Worker with a D1 database, in plain TypeScript with no packages.

The website does not need it to run. Without `PUBLIC_API_URL` the site uses the same code inside the page, with example data kept in the browser.

## Put it online

Run every command below in this folder (`cd api`), where `wrangler.jsonc` is.

1. `npx wrangler d1 create zahra-florist`, then copy the id into `wrangler.jsonc`.
2. `npx wrangler d1 migrations apply zahra-florist --remote`
3. `npx wrangler secret put SECRET` with at least 32 random characters.
   Then make a staff passcode with `npx tsx hash.ts "a long passcode"` and store the result with `npx wrangler secret put STAFF_HASH`.
4. Set `ORIGINS` in `wrangler.jsonc` to the address of the website without a path (for example `https://name.github.io`), then `npx wrangler deploy`.
5. Build the website with `PUBLIC_API_URL` set to the address of the Worker.

## How it is built

- `src/site.ts`: what can be booked, when, for how much and for how many people
- `src/rules.ts`: dates and free places
- `src/routes/`: one file per subject
- `src/store.ts`: the few storage calls the routes use, answered by D1 (`sql-store.ts`) or by the browser
- `migrations/`: the tables

The tests in `/tests` run every route against both the real SQL and the browser storage.
