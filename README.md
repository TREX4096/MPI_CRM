# Family Land Registry (Bihar)

A private, bilingual (English/Hindi) family land-asset registry: current and
historical land, ownership, revenue records, legal matters, documents and map
references. Built from `plan.md`, which is the source of truth for scope —
read it before changing this codebase.

This is a **family recordkeeping and monitoring tool**, not a government
land-record system, title opinion, legal verification service or substitute
for certified records and professional legal advice.

## Stack

- Next.js 16 (App Router, TypeScript, Tailwind v4)
- Supabase (Postgres + Auth + Storage), accessed only through RLS-respecting
  clients — this codebase never uses the `service_role` key in a request path
- Zod validation on every server action
- Node's built-in test runner via `tsx` (unit) + Playwright (end-to-end,
  requires a real Supabase project)

## Architecture

```
Browser
  -> Next.js Server Components / Server Actions / Route Handlers
       -> Supabase Auth (session cookies via @supabase/ssr)
       -> Supabase Postgres (RLS-enforced on every table)
       -> Supabase Storage (private buckets: "documents", "maps")
```

Every table that holds family data carries a `family_id` and is protected by
Row Level Security. See `supabase/migrations/` for the schema and policies,
and `src/lib/family/guard.ts` for the server-side authorization helpers used
in every mutating server action (defense-in-depth on top of RLS, not a
replacement for it).

## Getting started

1. **Create a Supabase project** at <https://supabase.com> (there is no
   Docker available in this repo's original dev environment, so the schema
   could not be applied to a live project or verified end-to-end here — you
   must do this once, yourself).
2. Install the Supabase CLI (`npm i -g supabase` or see Supabase's docs) and
   link it to your project, or paste the SQL migrations into the Supabase
   SQL editor in order:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push   # applies everything in supabase/migrations, in order
   ```
   Then optionally seed Bihar's district reference list:
   ```bash
   psql "<connection-string>" -f supabase/seed.sql
   ```
3. Copy `.env.example` to `.env.local` and fill in your project's URL and
   anon/publishable key from Project Settings → API.
4. Install dependencies and run the app:
   ```bash
   npm install
   npm run dev
   ```
5. Create an account at `/signup`, then promote yourself: open the Supabase
   SQL editor and run
   `select public.create_family_with_owner('My Family', 'en');` while
   authenticated as that user (or call it via the app's onboarding page at
   `/onboarding`, which calls the same function for you — this is the normal
   path; the SQL editor is only a fallback).
6. Everyone else signs up at `/signup` (this grants no access by itself),
   then a `family_admin`/`super_admin` invites them by email from
   **Family & Access** inside the app.

## Manual configuration required (could not be done in this environment)

- **Create the Supabase project itself** and run the migrations against it —
  this environment had no Docker and no Supabase account access, so the
  schema has been written and reviewed but never executed against a live
  Postgres instance. Run `npm run build` and exercise the golden path
  yourself after connecting a real project, and fix anything migration-order
  or policy-related that only shows up against real Postgres.
- **Vercel project + environment variables** (`NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`), and the Supabase
  Auth redirect URL allowlist for your local, preview and production
  domains.
- **Storage bucket file-size limit** is set to 25 MiB in
  `supabase/config.toml` for local dev; set the equivalent in your hosted
  project's Storage settings.
- **Backups**: configure Supabase's point-in-time recovery / backup schedule
  and test a restore into a non-production project before onboarding real
  family data (plan.md section 11).
- **PostGIS**: not enabled by default. Parcel geometry is stored as plain
  GeoJSON (`jsonb`) for portability; enable the `postgis` extension yourself
  and add a derived `geometry` column in a follow-up migration if you want
  spatial indexing/queries.

## What is intentionally not built yet

- **OCR-assisted extraction (plan.md Phase 8)**: not implemented. All
  document metadata is entered manually, exactly as the plan requires before
  OCR is even considered.
- **PDF exports**: only the CSV land-register export
  (`/app/exports/land-register`) is implemented; other reports in plan.md
  section 8 (plot-wise sheet, deed register, document checklist, etc.) are
  not yet built as dedicated export endpoints, though the underlying data is
  all visible in the app.
- **Georeferencing control-point editor**: the `georeferencing_control_points`
  table and policies exist, but there is no UI yet to place control points on
  a scanned map sheet — geometry today is entered as pasted GeoJSON.
- **Email/WhatsApp notifications**: by design, deferred (plan.md section
  3.10) — only in-app notifications exist.
- **Full per-field Hindi translation**: navigation, authentication, status
  labels and government terminology are bilingual; most data-entry form
  field labels are English-only. Extending `src/lib/i18n/dictionaries` is
  mechanical but was not exhaustively done for every field across ~20 forms.
- **End-to-end and RLS-with-two-real-users tests**: written
  (`tests/e2e/golden-path.spec.ts`, see also the RLS checklist below) but not
  executed, since there is no live Supabase project in this environment.

## Testing

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run test        # node:test (via tsx) unit tests (pure logic: area
                     # units, ownership fractions, document sniffing,
                     # i18n parity — none need a database). Vitest/Vite
                     # are intentionally not used here: their bundler's
                     # native binaries (Rollup/Rolldown) were blocked by
                     # this machine's Windows Application Control policy.
npm run test:e2e    # playwright; needs PLAYWRIGHT_BASE_URL + E2E_OWNER_EMAIL
                     # / E2E_OWNER_PASSWORD against a real Supabase project
```

### Manual RLS test checklist (plan.md section 5 rule 14)

Before onboarding real data, verify with **two separate Supabase accounts**
in **two separate families**:

1. Sign up as both User A and User B; each creates their own family via
   `/onboarding`.
2. Confirm A cannot see B's Mauzas, plots, deeds, documents or audit log
   (switch family context — there should be nothing to switch to).
3. Within one family, invite a third user as `family_viewer`; confirm they
   can read records but every create/update form is hidden and the
   underlying server actions reject their writes (`requireEditorContext`
   throws, and even if it didn't, RLS would reject the insert/update).
4. Confirm a `family_editor` cannot open **Family & Access**'s invite/role
   controls (they are hidden, and `requireAdminContext` / the
   `family_memberships` RLS policies reject the attempt regardless).
5. Revoke a member (`status = 'revoked'`) and confirm their next request is
   denied immediately — `is_active_family_member` only matches
   `status = 'active'`.

## Project layout

- `supabase/migrations/` — every schema change and RLS policy, in order.
  `supabase/seed.sql` — Bihar state + district reference names only (no
  family/person/land data).
- `src/lib/supabase/` — browser/server Supabase clients, session-refresh
  middleware, and the hand-maintained `database.types.ts` (see the comment
  at the top of that file for why, and how to regenerate it for real once a
  live project exists).
- `src/lib/family/` — family/membership context, the editor/admin
  authorization guards, and family-switching.
- `src/lib/i18n/` — English/Hindi dictionaries and the language provider.
- `src/lib/land/area.ts`, `src/lib/land/ownership.ts` — the only two pieces
  of actual business-rule logic the plan calls out explicitly (unit
  conversion caution, exact-fraction ownership shares); both are unit
  tested.
- `src/app/app/...` — the protected application, one folder per module,
  each with its own `actions.ts` (server actions) next to its `page.tsx`.
