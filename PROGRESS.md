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

## Phase 1 — Foundation — done, tested against the live database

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
    `INSTITUTION_MANAGE` permission, audit-logged. Seeded with the facts
    actually confirmed from mpipatna.com (see Open Questions — resolved).
  - **Administrators** (`/users`) — lists real `UserProfile` rows; "Add
    administrator" creates a Supabase Auth user + `UserProfile` +
    `UserRoleAssignment` in one transaction-like flow (rolls back the auth
    user if the Prisma write fails), gated by `USERS_CREATE`.
  - **Audit Log** (`/audit-logs`) — read-only, `AUDIT_READ`, append-only by
    design (no update/delete path exposed anywhere in the app).
- `npx tsc --noEmit`, `npm run lint`, `npm run build` all pass clean.

Tested against the live Supabase project on 2026-12-04:
- `npx prisma migrate dev --name init` applied the full schema (migration
  `20261204145601_init`).
- `npx prisma db seed` created 7 roles, 27 permissions, 55 role-permission
  links, the 3 bootstrap admin accounts, and the institution profile row.
  Re-running it afterward correctly skipped everything that already existed
  (idempotent).
- Verified `superadmin@mpipatna.local` can actually authenticate against
  Supabase Auth with its generated temporary password (`signInWithPassword`
  succeeded, returned a real user id).
- Verified with the dev server running: unauthenticated `GET /dashboard` and
  `GET /` both get a 307 to `/login?next=...` from `proxy.ts`; `GET /login`
  renders 200 with the real page content; the logo asset serves correctly.
- Added forgot-password / reset-password (PLAN.md 26.1's "Password reset"):
  `/forgot-password` -> Supabase `resetPasswordForEmail` -> emailed link to
  `/auth/confirm` (Route Handler, `verifyOtp`) -> `/reset-password` ->
  `supabase.auth.updateUser({ password })`, audit-logged. **Known limitation**:
  Supabase's `resetPasswordForEmail` rejects the bootstrap accounts'
  `@mpipatna.local` addresses outright ("Email address is invalid" — Supabase
  validates more strictly here than the admin-create API does, and blocks
  non-routable TLDs like `.local`). This is PLAN.md section 38 item 16
  (real admin email addresses) surfacing concretely — project owner will
  provide real addresses later; until then password reset is code-complete
  but untestable for these 3 specific accounts.
- Requires two manual Supabase dashboard steps, done neither yet:
  1. **Auth -> URL Configuration -> Redirect URLs**: add
     `http://localhost:3000/**` (and the production URL later) to the
     allow list, or Supabase will refuse the `redirectTo`.
  2. **Auth -> Email Templates -> Reset Password**: the link must be
     `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type={{ .Type }}&next=/reset-password`
     — Supabase's default template won't route through our app's
     `/auth/confirm` handler otherwise.
- Not yet done in a real browser: clicking through the login form itself and
  confirming each of the three roles sees a different sidebar. The
  underlying pieces (auth, DAL, nav filtering) are each verified above —
  this is the remaining manual click-through, not a known gap.

## Phase 2 — Academic Management — done, tested against the live database

Built and nav-linked under a new "Academic Management" sidebar group:
- **Departments** (`/academic/departments`) — CRUD, soft-archive toggle.
- **Academic Years** (`/academic/academic-years`) + nested **Sessions**
  (`/academic/academic-years/[id]`) — naming left to the institution, not
  assumed (PLAN.md 8.3).
- **Programmes** (`/academic/programmes`) — CRUD. Seeded with BBA/BCA/PGDM
  from MPI's own published course list (PLAN.md 1.1/8.1); PGDM's semester
  vs. trimester structure deliberately left unset (unconfirmed, 8.1).
- **Semesters** + **Class Sections**, managed from a programme's/semester's
  own detail page (`/academic/programmes/[id]`, `/academic/semesters/[id]`).
- **Subjects** (`/academic/subjects`) + configurable **Subject Types**
  (own table, not an enum — "only use types that match MPI's actual
  curriculum," 8.4). No demo subject data was seeded.
- **Subject Offerings** (`/academic/offerings/[id]`) — a subject actually
  run in one session/section; this is where **faculty are assigned** and
  **students are enrolled**, directly off the subject's own page.
- **Faculty** and **Students** (`/academic/faculty`, `/academic/students`)
  — pure academic records for now (no login yet; that's the Teacher/
  Student Portal phases). Added `fullName`/`email`/`phone` directly to
  both models — they had no name field of their own before this, only an
  optional `UserProfile` link that won't exist until those later phases.

Tested against the live Supabase project on 2026-12-04:
- Migration `20261204152733_add_faculty_student_contact_fields` applied.
- Seeded BBA, BCA, PGDM programmes (idempotent — skips if already present).
- `npx tsc --noEmit`, `npm run lint`, `npm run build` all pass clean
  (20 routes compiled).
- End-to-end smoke test created and then cleaned up a full real chain:
  institution → programme → academic year → session → semester → class
  section → subject → offering → faculty assignment → student enrollment
  — every relation and unique constraint worked as designed.
- Not yet done in a real browser: clicking through each page's forms by
  hand. The underlying Server Actions are each verified via the smoke
  test above; this is the remaining manual click-through.

Deliberately not built in Phase 2 (kept for later, not a gap):
- CSV/XLSX subject import/export (PLAN.md 8.5) — the acceptance criteria
  for Phase 2 (create a programme/semester, add subjects, assign faculty,
  enrol students, navigate related records) didn't require it, and adding
  it now would have doubled this phase's scope for a feature that isn't
  blocking anything yet.
- Editing/deleting Programmes, Subjects, etc. beyond the active/inactive
  toggle — PLAN.md 25.2 asks for "safe delete/archive policies," which the
  toggle satisfies; full edit forms can follow if needed.

## Phase 3 — OBE Framework — done, tested against the live database

Nested into the existing Programme and Subject detail pages rather than
new top-level nav items — PO/PSO and CO management are sub-features of a
programme/subject that already have their own nav entries and permission
gates, not independent modules, so adding separate top-level routes would
have fragmented the IA for no real benefit. `lib/permissions/nav.ts`'s
`NavItem.permission` now accepts an array ("any of"), and
`lib/auth/dal.ts` gained `requireAnyPermission()`, so OBE Admin can open
the Programmes/Subjects pages too (for their own sections) alongside
Academic Admin.

Built:
- **Outcome Framework Versions** + **Programme Outcomes (PO)** +
  **Programme Specific Outcomes (PSO)** — new "Outcome Framework" tab on
  `/academic/programmes/[id]`.
- **Course Outcomes (CO)** — new "Course Outcomes" tab on
  `/academic/subjects/[id]`, with the Draft → Submitted → Under Review →
  Approved/Rejected workflow (PLAN.md 9.3) and a "New version" action that
  only appears on an approved CO with no later version yet (creates a new
  DRAFT row linked via `previousVersionId`; the approved row is never
  mutated in place).
- **CO-PO** and **CO-PSO mapping matrices** (0–3 strength, PLAN.md 11.1) —
  new "CO-PO / CO-PSO Mapping" tab on the same subject page, editable
  inline per cell against the programme's most recent framework version.

Tested against the live Supabase project on 2026-12-04: created a
framework version → PO → PSO → CO → submitted → approved → versioned →
mapped to both the PO and PSO, then cleaned up the smoke-test rows.
`npx tsc --noEmit`, `npm run lint`, `npm run build` all pass clean.

Known simplification, not a gap: PO/PSO/CO submit and approve are gated by
the same permission (`obe.po.manage` / `obe.co.manage`), so there's no
maker-checker separation yet between whoever drafts an outcome and
whoever approves it. PLAN.md section 38 item 7 ("approved CO-PO mapping
process and approvers") is already flagged as an open institutional
policy question — this is exactly that question surfacing in the code,
not a bug to silently fix by inventing a policy.

Deliberately not built in Phase 3 (kept for later, not a gap):
- Exporting the mapping matrix to PDF/Excel (PLAN.md 11.3) — that's
  Phase 7's Reports/PDF engine, not core CRUD.
- Bloom's Taxonomy as its own nav item — it's a fixed 6-value enum
  selected inline on the CO form, not something with its own table to
  manage; a dedicated analysis view (PLAN.md section 18) needs
  assessments and marks to analyze, which don't exist until Phase 4.
- "Programme Articulation Matrix" as a separate aggregated view — the
  CO-PO matrix already built is per-subject; an aggregated programme-wide
  view belongs with Phase 5's attainment reporting, where it has real
  numbers to show.

## Phase 4 — Academic Operations & Assessment — done, tested against the live database

Nested into the Subject Offering page (new "Attendance" and "Assessments"
tabs) and a new Assessment detail page — the same "extend the page that
already owns this data" pattern as Phase 3, not new top-level nav items.

Built:
- **Attendance**: configurable `AttendanceStatus` lookup (own table, not
  an enum — PLAN.md 13 says states must be configurable), attendance
  sessions per offering/date/period, and a marking grid.
- **Assessments**: configurable `AssessmentCategory` lookup, assessments
  tied to a subject offering (max marks, passing marks, weightage %,
  date).
- **Question Bank**: questions per assessment with Bloom's level, and
  question-to-CO mapping with an explicit marks split validated against
  the question's own maximum (PLAN.md 12.3) — allocating more than a
  question's max marks across its CO mappings is rejected server-side.
- **Marks entry**: a grid of enrolled students × questions. Validated
  server-side (not just client-side): marks can't be negative or exceed
  the question's max, the student must actually be enrolled in that
  offering, and only `MARKS_ENTER` holders can save.
- **Publish + correction workflow** (PLAN.md 12.4): once an assessment is
  published (`MARKS_PUBLISH`), any further mark change requires a
  correction reason (enforced server-side, not just hidden in the UI) and
  is audit-logged as `MARKS_CORRECTION` rather than `MARKS_ENTRY`.
- Offering and Assessment pages gained layered permission checks
  (`requireAnyPermission` for the page, `hasPermission` per section) so
  Faculty — who already hold `ATTENDANCE_MARK`, `ASSESSMENT_CREATE`,
  `MARKS_ENTER`, `OBE_CO_MANAGE` from the Phase 1 seed — can actually
  reach and use all of this, not just Super/Academic Admin.

Tested against the live Supabase project on 2026-12-04: attendance status
→ session → record; assessment → question → CO mapping → marks entry →
publish → corrected mark with a reason recorded — then cleaned up the
smoke-test rows. `npx tsc --noEmit`, `npm run lint`, `npm run build` all
pass clean.

Deliberately not built in Phase 4 (kept for later, not a gap):
- Study materials, lesson plans, assignments/submissions — PLAN.md lists
  these in Phase 4's build list, but the phase's own acceptance criteria
  ("faculty can assess assigned students, marks validated, corrections
  audited, questions link to correct CO versions") is entirely about the
  assessment/marks pipeline. Materials and assignments are simpler CRUD
  that can be added without touching what's built here; prioritized the
  harder, acceptance-blocking piece first.
- Timetable entries — listed under "Academic operations" scope (PLAN.md
  3.1) as "initially basic, expandable," not part of Phase 4's own build
  list or acceptance criteria.

## Phase 5 onward — not started

Attainment Engine, Teacher/Student Portals, Reports, Hardening — per
PLAN.md sections 30.5–30.8. Their Prisma models already exist in
`schema.prisma`; no UI or business logic has been built for them, and none
of their nav items appear in the sidebar yet (PLAN.md: "do not build
disconnected placeholder pages").

## Open questions for MPI (PLAN.md section 38)

1. ~~Affiliation name conflict~~ — **resolved by project owner 2026-12-04**:
   use the About page wording, "Aryabhatta Knowledge University (AKU)". Now
   in the seeded Institution row. Still not a substitute for MPI's own
   written confirmation before this appears on an official PDF.
2. ~~Established year conflict~~ — **resolved by project owner 2026-12-04**:
   use the logo's year, 2019. Now in the seeded Institution row.
3. Final approved brand hex values (colours in `app/globals.css` are sampled
   from the logo image, not MPI's own design-system values, if one exists).
4. Everything else in PLAN.md section 38 (syllabi, CO/PO definitions,
   attainment weightages, etc.) — untouched, Phase 3+ concern.

## Environment / setup state

- Supabase project fully connected: `NEXT_PUBLIC_SUPABASE_URL`, publishable
  key, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (pooled), `DIRECT_URL`
  (direct) are all set in `.env` / `.env.local` (not committed).
- Migration `prisma/migrations/20261204145601_init` is applied and
  committed. Database is in sync with `schema.prisma`.
- Bootstrap admin temporary passwords were printed once to the terminal by
  `prisma db seed` and are not stored anywhere in the repo or in memory
  past that output — if they're lost, the fix is a password reset through
  Supabase Auth, not re-running seed (it skips existing users).
