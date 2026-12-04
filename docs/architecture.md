# Architecture

## Request flow

```
Browser
  -> proxy.ts (session refresh, optimistic redirect only)
  -> Server Component / Server Action / Route Handler
       -> lib/auth/dal.ts  (real permission check, reads Supabase + Prisma)
       -> lib/prisma/client.ts  (Prisma Client, @prisma/adapter-pg)
            -> Supabase Postgres
```

Supabase Auth owns credentials and sessions. `UserProfile` (Prisma) owns
academic identity, role assignments and status, linked 1:1 via
`supabaseUserId`. Every protected page/action calls `requirePermission()`
or `requireUser()` from `lib/auth/dal.ts` — nav-item visibility
(`lib/permissions/nav.ts`) is cosmetic only, never the security boundary
(PLAN.md 5.3).

## Why `proxy.ts` and not `middleware.ts`

Next.js 16 renamed `middleware.ts` to `proxy.ts`; behavior is unchanged.
`proxy.ts` here only refreshes the Supabase session cookie and does
*optimistic* (cookie-only) redirects for signed-out/signed-in routing. It
does **not** check permissions — that happens server-side in the DAL, per
the Next.js authentication guide's split between optimistic and secure
checks.

## Why Cache Components is off

`next.config.ts` does not set `cacheComponents: true`. Next 16 offers this
as an opt-in model where components reading `cookies()`/`headers()` must
sit behind a `<Suspense>` boundary and use `'use cache: private'` to get a
cache lifetime. Almost every page in this app reads the session and is
permission-filtered per user, so there's no caching upside here — just
extra Suspense boilerplate. Revisit this in Phase 8 (performance hardening)
if a specific page would benefit.

## Why a Postgres driver adapter instead of the built-in engine

Prisma 7's standard SQL workflow uses `@prisma/adapter-pg` (`lib/prisma/client.ts`)
rather than connecting through Prisma's bundled query engine binary. The
singleton pattern there avoids exhausting Supabase's connection limit across
Next.js hot reloads in development.

## Why Prisma CLI and the app read different connection strings

`prisma7.config.ts` (used only by `prisma migrate`/`studio`/`db pull`) points
at `DIRECT_URL` — the CLI's schema-engine needs a direct connection, not one
going through Supabase's transaction pooler. The app's own `PrismaClient`
(`lib/prisma/client.ts`) is configured independently and uses the pooled
`DATABASE_URL`, appropriate for many short-lived serverless-style requests.

## Permission model

See `docs/permissions.md`.

## Schema

See `docs/database.md` and the comments at the top of `prisma/schema.prisma`.
