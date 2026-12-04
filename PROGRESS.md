# MPI ERP — Progress Log

Tracks what's actually built and working, against PLAN.md's phases. Updated
as each phase lands. "Done" means database-connected and tested, not just a
UI shell (PLAN.md section 36: "do not mark a feature complete when only its
UI exists").

## Phase 0 — Discovery and design — done

- Inspected the official site (https://mpipatna.com/) and logo asset.
- Confirmed from the live site: official name "Magadh Professional
  Institute", tagline "BBA · BCA · PGDM", affiliation stated as "Aryabhatta
  Knowledge University (AKU)" (About page) vs "AKU University" (header) —
  **unresolved**, see Open Questions below. Address: Nasriganj, Danapur,
  Patna – 800012, Bihar. Approved by AICTE.
- Sampled brand colours directly from logo pixels (see `app/globals.css`
  header comment): burgundy `#6E0C3B`, gold `#CFA34E`, green `#016837`.
  Close to PLAN.md's provisional palette but not identical — these are the
  values actually in use now, pending MPI's written sign-off.
- Logo saved to `public/branding/mpi-logo.webp`.
- Architecture, Prisma schema and data model: done (see `prisma/schema.prisma`,
  covers every model group in PLAN.md section 25).
- Wireframes: not produced as separate artifacts — the dashboard shell and
  forms built in Phase 1 serve as the working equivalent.
- Syllabus / academic calendar / OBE policy documents: not supplied yet —
  nothing invented, see Open Questions.

## Phase 1 — Foundation — done, pending live DB test

Built:
- Next.js 16 (App Router, TypeScript, Tailwind v4, shadcn/ui), MPI brand
  design tokens in `app/globals.css`.
- Prisma 7.10.1 (pinned stable — npm's "latest" tag currently points at an
  8.0.0 release candidate) with the `@prisma/adapter-pg` driver adapter.
- Supabase SSR auth: `proxy.ts` (Next 16's renamed `middleware.ts`) refreshes
  sessions and does optimistic redirect; `lib/auth/dal.ts` is the real,
  server-side permission boundary (Data Access Layer pattern).
- RBAC schema: `Role` / `Permission` / `RolePermission` / `UserRoleAssignment`,
  seeded by `prisma/seed.ts` with three bootstrap roles (Super Admin,
  Academic Admin, OBE Admin) plus Principal/HOD/Faculty/Student for later
  phases.
- Dashboard shell: collapsible sidebar (permission-filtered nav), topbar
  (breadcrumb, user menu, sign-out), back-navigation with safe fallback,
  loading skeletons, error boundary, empty states.
- First real DB-connected vertical slices:
  - **Institution Profile** (`/settings/institution`) — full create/update,
    `INSTITUTION_MANAGE` permission, audit-logged.
  - **Administrators** (`/users`) — lists real `UserProfile` rows; "Add
    administrator" creates a Supabase Auth user + `UserProfile` +
    `UserRoleAssignment` in one transaction-like flow (rolls back the auth
    user if the Prisma write fails), gated by `USERS_CREATE`.
  - **Audit Log** (`/audit-logs`) — read-only, `AUDIT_READ`, append-only by
    design (no update/delete path exposed anywhere in the app).
- `npx tsc --noEmit`, `npm run lint`, `npm run build` all pass clean.

Not yet tested (blocked on live credentials):
- Actual sign-in against a real Supabase project.
- Running `prisma migrate dev` against the real database (DATABASE_URL /
  DIRECT_URL are still placeholders in `.env`).
- Running `prisma db seed` to create the three bootstrap admin accounts.
- Verifying each of the three roles sees a different permission set in a
  real browser session.

**Phase 1 acceptance criteria (PLAN.md section 30) will be marked done only
after the above live-DB tests pass.**

## Phase 2 onward — not started

Academic Management, OBE Framework, Assessment, Attendance, Attainment
Engine, Teacher/Student Portals, Reports, Hardening — per PLAN.md sections
30.2–30.8. Their Prisma models already exist in `schema.prisma`; no UI or
business logic has been built for them, and none of their nav items appear
in the sidebar yet (PLAN.md: "do not build disconnected placeholder pages").

## Open questions for MPI (PLAN.md section 38)

Nothing below has been assumed into the running application — these are
flagged, not resolved:

1. **Affiliation name conflict**: homepage header says "Affiliated to AKU
   University"; the About page says "Aryabhatta Knowledge University (AKU)".
   Which is the exact legal form for official documents?
2. **Established year conflict**: the logo reads "ESTD 2019"; the website
   text says "Established 2022". Which is correct?
3. Final approved brand hex values (colours above are sampled from the logo
   image, not MPI's own design-system values, if one exists).
4. Everything else in PLAN.md section 38 (syllabi, CO/PO definitions,
   attainment weightages, etc.) — untouched, Phase 3+ concern.

## Environment / setup state

- Supabase project connected for `NEXT_PUBLIC_SUPABASE_URL` and the
  publishable key (in `.env.local`, not committed).
- Still needed in `.env.local` / `.env`: `SUPABASE_SERVICE_ROLE_KEY`,
  `DATABASE_URL` (pooled/transaction connection), `DIRECT_URL` (direct
  connection, used by the Prisma CLI for migrations).
- No migration has been generated or run yet — `prisma/migrations/` does
  not exist. First command once credentials land:
  `npx prisma migrate dev --name init`.
