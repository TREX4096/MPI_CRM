# Installation & Deployment Guide

## Prerequisites

- Node.js 22+ (this project's `prisma-client` generator and `vitest` both
  require it).
- A Supabase project (Postgres + Auth + Storage) — see
  `PLAN.md` section 27 for why the Free plan is fine for development/pilot
  but not for production (no PITR/automated backups; see `BACKUP.md`).
- Git.

## Environment variables

Two files, both untracked (`.gitignore`), both required:

**`.env`** — used by the Prisma CLI (`prisma migrate`, `prisma generate`):

```
DATABASE_URL=   # pooled connection string (pgbouncer), used by the app at runtime
DIRECT_URL=     # direct connection string, used only by Prisma migrations
```

**`.env.local`** — used by the Next.js app and the Supabase Admin API:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # server-only; never expose to the client bundle
NEXT_PUBLIC_APP_URL=
```

All four Supabase values and both connection strings come from the
Supabase project's own dashboard (Project Settings → API, and → Database).

## Local setup

```
npm install
npx prisma migrate deploy   # applies every committed migration; never `prisma db push` (PLAN.md 26.3)
npx prisma generate
npx tsx prisma/seed.ts      # creates the three bootstrap admin accounts (PLAN.md 5.1) with
                            # randomly generated passwords printed ONCE to the terminal --
                            # save them immediately, they are never stored anywhere
npm run dev
```

Then sign in at `/login` with one of the bootstrap admin accounts the seed
just printed.

## Verification before trusting a change

This project's working rhythm (every phase in `PROGRESS.md` was verified
this way before being committed):

```
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
```

All four must pass clean. `next build`'s static analysis does **not**
catch every runtime-only failure (passing a function across the Server →
Client Component boundary, a Base UI context requirement, a react-pdf
render error) — those have only ever surfaced via an actual request against
a running server. If you're touching anything UI/runtime-sensitive, the
established pattern is: build a production bundle (`npm run build && PORT=X
npm run start`), then drive it with a temporary Playwright script
(`npm install -D playwright && npx playwright install chromium`), and
**remove Playwright again afterward** — it adds no runtime value and costs
real size on every deploy.

## Deployment (GitHub + Vercel + Supabase)

This is the architecture actually running in production for this project
(PLAN.md 27.2):

1. Push to a GitHub repository.
2. Connect that repository to a new Vercel project.
3. In Vercel's project settings → Environment Variables, add all six
   variables above, **scoped to Production** (not just Preview — a value
   that only exists under "Preview" silently does nothing in production,
   which is a real failure mode this project hit once).
4. Vercel's build runs `npm run build`; it does **not** run migrations —
   run `npx prisma migrate deploy` against the production database
   yourself (from CI or locally, pointed at the production
   `DATABASE_URL`/`DIRECT_URL`) before or during the first deploy, and
   after every migration added afterward.
5. Push to the connected branch (`main`) to trigger every subsequent
   deploy automatically.

### Health check

`GET /api/health` is unauthenticated by design (PLAN.md section 32) — point
an uptime monitor at it. It returns `{"status":"ok","timestamp":...}` with
a 200, or `{"status":"error"}` with a 503 if the database is unreachable.
