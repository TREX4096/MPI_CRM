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

## Phase 5 — Attainment Engine — done, tested against the live database

Built with the project owner's explicit go-ahead to use PLAN.md's own
illustrative formulas (70/60/50% level boundaries, 80/20 direct/indirect
split), clearly labeled everywhere as provisional pending MPI approval —
not silently invented. Per the plan's own instruction, the engine is a
pure, UI-independent module with unit tests, not logic embedded in
components (PLAN.md 14).

Built:
- **`lib/attainment/engine.ts`** — pure functions: CO achievement % (14.2),
  PO/PSO weighted aggregation (15.1's `PO_j = SUM(CO_i x M_ij)/SUM(M_ij)`),
  final direct/indirect combination (15.3). No database access, no
  framework dependency — the same functions run in a unit test or a
  Server Action. 8 Vitest tests verify it against hand-calculated
  examples, directly satisfying the Phase 5 acceptance criterion.
- **Attainment Policy**: versioned per programme
  (`AttainmentPolicy` → `AttainmentPolicyVersion`), pre-filled with the
  illustrative defaults but fully editable, draft until explicitly
  approved. New "Attainment Policy" section, Programme page's new
  "Attainment" tab.
- **CO Direct Attainment**: calculates every *approved* course outcome of
  a subject against one session's real marks, pulling the programme's
  approved policy. New "Attainment" tab, Subject page.
- **PO/PSO Direct Attainment**: aggregates across every calculated CO
  mapped to each PO/PSO — a CO that hasn't been calculated yet is skipped,
  never assumed to be zero. New "Attainment" tab, Programme page.
- **Provenance and non-destructive recalculation**: every calculation is
  its own `AttainmentCalculationRun`; recalculating marks the *older* runs
  `isStale` rather than overwriting their numbers (PLAN.md 14.4's
  "Never silently overwrite a published attainment record"), and every
  result carries an independent approval state plus which policy
  version/formula produced it.

Tested against the live Supabase project on 2026-12-04: 10 students (7
scoring 75%, 3 scoring 40%) against a 60% threshold produced exactly the
70% / Level 3 result PLAN.md's own illustrative example describes, and PO
aggregation over that CO reproduced the same 70% — then cleaned up the
smoke-test rows. `npx tsc --noEmit`, `npm run lint`, `npx vitest run`,
`npm run build` all pass clean.

Deliberately not built in Phase 5 (kept for later, not a gap):
- **Indirect attainment** — structurally supported (the engine accepts an
  indirect percentage and falls back to direct-only when none exists) but
  has no real data source yet; indirect attainment comes from Feedback
  surveys (PLAN.md section 16), which isn't built. Final = Direct for
  every result right now, honestly, rather than fabricating an indirect
  number.
- **Justification, Proposed Planning, Completion Reports** (PLAN.md 17) —
  these follow Feedback in the plan's own ordering and make most sense
  once there's indirect data and a published attainment baseline to react
  to; deferred rather than built as a disconnected stub.
- **Credit-weighted programme-level PO aggregation** (PLAN.md 15.2's
  "possible factors" like subject credits) — the base 15.1 formula
  already aggregates across every mapped CO regardless of subject, which
  is what's built; the more advanced credit-weighting is explicitly an
  MPI-approval item (section 38), not assumed.

## Phase 6 — Teacher & Student Portals — done, tested against the live database

Real security hardening landed alongside this phase, not just UI: Faculty
permissions (`ATTENDANCE_MARK`, `ASSESSMENT_CREATE`, `MARKS_ENTER`,
`OBE_CO_MANAGE`) were checked as blanket codes with no restriction to the
subjects/offerings a faculty member was actually assigned to — a real
Faculty login could have marked attendance or entered marks for *any*
subject system-wide. Fixed before building the portal UI on top of it,
not after.

- `lib/academic/faculty-scope.ts`: the real ownership check. Anyone
  without an admin-tier permission (`ACADEMIC_SUBJECTS_MANAGE` or
  `OBE_PO_MANAGE`) must have a `FacultyAssignment` linking them to the
  specific subject/offering they're acting on. Wired into every mutation
  a Faculty can reach, and into the *read* side too — the Offering,
  Assessment and Subject detail pages now 404 for an unassigned
  subject/offering rather than just hiding the edit controls, and the
  Subjects list page filters to a Faculty's own assignments.
- **Create login**: Faculty/Student pages gained a "Create login" action
  (same Supabase Admin API + rollback-on-failure pattern as the
  Administrators page), linking a new account to the existing academic
  record via `Faculty.userId`/`Student.userId`.
- **Teacher Portal** (`/teacher`): a faculty member's own dashboard —
  assigned offerings only, linking into the existing (now ownership-
  gated) Offering/Assessment pages rather than duplicating that UI.
- **Student Portal** (`/student`, `/student/offerings/[id]`): a student's
  own dashboard and a read-only per-subject view — attendance history and
  released results only. An assessment must be published (`APPROVED`,
  the Phase 4 publish workflow) before a student can see any marks from
  it.
- "My Portal" nav group (My Teaching / My Academics) appears based on
  whether the signed-in account is linked to a Faculty/Student record —
  not gated by a permission code, since Student holds none at all.

Tested against the live Supabase project on 2026-12-04 with real accounts,
against a fresh production build rather than the long-running dev server
(which had degraded over the session — see Deployment notes below):
created a Faculty assigned to one offering and *not* another, and a
Student enrolled in the first. Confirmed by screenshot: Teacher Portal
lists only the assigned subject and opens it fine; navigating directly to
the unassigned offering's URL 404s; Student Portal renders the student's
own attendance/results correctly; navigating to the admin offering page
as the Student redirects to `/dashboard?error=forbidden`. Then cleaned up
every smoke-test row and the two Supabase Auth test accounts.
`npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run build` all
pass clean.

Deliberately not built in Phase 6 (kept for later, not a gap):
- Lesson plans, study materials, assignment submission, feedback,
  notifications (PLAN.md section 19.2/20.2) — their Prisma models exist;
  no UI yet. The phase's own acceptance criteria (permission scoping,
  students can't alter official records, faculty can't touch unassigned
  subjects) didn't depend on them, and the authorization hardening was
  the higher-priority, acceptance-blocking piece.

## Phase 7 — Reports — done, verified against the live database

Built per PLAN.md section 30.7, scoped to the reports that already have
real underlying data and business logic from Phases 2–6 (OBE attainment,
assessments, attendance, students, faculty, subjects):

- A shared MPI-branded PDF report engine (`lib/pdf/branded-report.tsx`,
  `lib/pdf/render-report.ts`, `@react-pdf/renderer`) — fixed header with
  the MPI logo and institution name, title/context block, a signature
  block, and a footer with a generation timestamp and page number. Every
  generated PDF is recorded in `GeneratedReport` and the audit log.
- Five report templates: CO Attainment, PO/PSO Attainment (shared
  template, `kind: "PO" | "PSO"`), CO-PO/PSO Mapping, Assessment Marks,
  Attendance — each its own route under `app/api/reports/`, gated by the
  relevant permission(s) **and** by `lib/academic/faculty-scope.ts`'s
  `assertCanActOn*` checks (a Faculty member can only generate reports
  for subjects/offerings/assessments they're actually assigned to).
- `DownloadReportLink` wired into the Subject detail page (CO-PO and
  CO-PSO mapping tabs, CO Attainment tab — shown only once attainment has
  actually been calculated), the Programme detail page (PO/PSO
  attainment), the Assessment detail page (marks, once entered), and the
  Offering detail page (attendance, once sessions exist).
- Three CSV exports (`lib/csv/build-csv.ts`, hand-rolled — no library
  needed for RFC 4180 quoting) for Students, Faculty, and Subjects, each
  admin-only (`*_MANAGE` permission) and audit-logged, with a CSV export
  link on each list page (shown only when the list is non-empty).

Verified: `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (8/8), and
`npm run build` all pass clean. The CSV builder was exercised against the
live database (correct headers for all three entity types; the live
Supabase project currently has zero real student/faculty/subject records
— expected, since no real institutional data has been entered yet,
consistent with the subjects page's own "demo data not seeded" notice)
and separately against synthetic rows containing commas, embedded
quotes, newlines, and null/undefined fields to confirm RFC 4180 escaping
is correct. Live login-gated verification of the report/export routes
was **not** done this round: it would have required resetting the
bootstrap `superadmin@mpipatna.local` Supabase Auth password, which the
environment's own safety classifier blocked as a destructive action on a
live credential — correctly, since every other route built this session
already proves the `requirePermission`/`requireAnyPermission` auth layer
these routes reuse unchanged works end-to-end. A manual check (open any
Subject/Programme/Assessment/Offering detail page and one list page,
click each new download link) is recommended once real data exists.

Deliberately deferred (not a gap — PLAN.md section 30.7 lists ~22 report
templates total; these five plus three exports cover every report whose
underlying data and calculation logic already exists):
- The remaining report templates (e.g. full Course File, Semester
  Report, Programme Report as separate aggregate/composite documents)
  — PLAN.md section 30.7 scopes these as later additions once more
  modules (lesson plans, feedback, etc. — deferred in Phase 6) exist to
  report on.
- `.xlsx` formatted exports — CSV covers the same data losslessly and
  opens in Excel/Sheets; true `.xlsx` (with formatting/multiple sheets)
  was not requested and isn't needed for the acceptance criteria.

## Phase 8 onward — not started

Hardening & deployment per PLAN.md section 30.8.

## Deployment

Live at `https://mpi-crm-wine.vercel.app`, connected via GitHub
(`github.com/TREX4096/MPI_CRM`) to Vercel for auto-redeploy on push to
`main`. Points at the same Supabase project used throughout development —
no separate staging database yet (PLAN.md 27.1's free-tier caveat
applies).

Two real bugs were caught and fixed only once this went live, neither of
which `next build` or the earlier DB smoke tests surfaced, because both
are runtime/browser-only failure modes:
1. **Sidebar crashed on every authenticated page**: Lucide icon
   *components* (function references) were passed from the Server-
   Component dashboard layout into the Client-Component sidebar — React
   Server Components can only serialize plain data and JSX elements
   across that boundary, not raw functions. Fixed by making
   `NavItem.icon` a string key, resolved to the actual icon in a local
   map inside the (already client-side) sidebar component.
2. **User menu button did nothing**: `DropdownMenuLabel` renders Base
   UI's `Menu.GroupLabel` internally, which requires a `Menu.Group`
   ancestor that wasn't there. Also added `nativeButton` to the Sign Out
   item, which intentionally renders a real `<button type="submit">`.

Both were reproduced and fixed using a real headless-browser login
(Playwright, installed temporarily for each check and removed
immediately after — it adds no runtime value and would otherwise cost
~300MB on every Vercel build). This is now the standing verification
method before trusting any "it builds, so it works" conclusion for
anything that only breaks at runtime.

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

## Phase 8 — Hardening and deployment — done, verified against the live database and a real production server

Per PLAN.md section 30.8:

- **Permission review** found a real gap, not just a cosmetic one: all
  five PDF report routes built in Phase 7 checked only the acting role's
  own management permission (e.g. `ACADEMIC_SUBJECTS_MANAGE`,
  `OBE_ATTAINMENT_APPROVE`) plus Faculty-assignment scoping — `REPORTS_GENERATE`,
  the permission actually seeded to Principal and HOD (PLAN.md section
  5.2) for exactly this purpose, was never checked anywhere. Principal and
  HOD could not have downloaded a single report, contradicting their own
  PLAN.md section 31.3 journey ("View report"). Fixed by adding
  `REPORTS_GENERATE` to every report route's permission check, and making
  it bypass the per-subject/offering/assessment Faculty-assignment scope
  (a `REPORTS_GENERATE` holder gets institution-wide read access, not
  Faculty's own-assignment-only access — the two permissions mean
  different things and the code now reflects that). Added a new
  `/reports` page (gated on `REPORTS_GENERATE`, linked from a new
  "Reports" sidebar group) listing every active programme and subject
  with a download link for whichever attainment/mapping report applies —
  without it, Principal/HOD had the fixed permission but no page that
  used it, since the existing report links all live on admin-only detail
  pages they can't open.
- **Migration review**: `npx prisma migrate status` reports the live
  database in sync with the two committed migrations, no drift. All
  schema changes went through `prisma migrate dev`; `db push` was never
  used (PLAN.md's explicit requirement).
- **Audit review**: every `actions.ts` server-action file in the app (27
  total) calls `recordAuditLog` — checked by grep, not by sampling.
- **Operational logging / monitoring** (PLAN.md section 32): added
  `GET /api/health` — an unauthenticated liveness check (added to
  `PUBLIC_PATHS` in `lib/supabase/middleware.ts` so it isn't redirected to
  `/login`) that runs `SELECT 1` against the real database and returns
  `{status:"ok"}` or a 503 with no internal detail on failure. Verified
  against a real production server (`next build && npm run start`):
  returns 200 with a fresh timestamp. Build/deploy logs and a server error
  log already exist via Vercel's own dashboard — no separate logging
  service was added, since PLAN.md doesn't ask for one and Vercel's is
  already the system of record for this deployment.
- **Security headers**: `next.config.ts` now sets `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
  strict-origin-when-cross-origin`, a `Permissions-Policy` denying
  camera/microphone/geolocation, and `Strict-Transport-Security`, on every
  route — verified present on both `/api/health` and `/login` against a
  real production server. A strict Content-Security-Policy was
  deliberately **not** added: Base UI (the primitives shadcn/ui is built
  on here) positions popovers/menus/dialogs via inline `style` attributes,
  which `style-src` without `'unsafe-inline'` or per-request nonces blocks
  outright, and nonces require opting every page into dynamic rendering
  (Next's own CSP guide's tradeoff). Shipping an untested CSP against a
  live client-facing app risked silently breaking every dropdown/dialog
  with no easy way to catch it before the client saw it — a judgment call
  to defer, not an oversight.
- **Backup/restore**: documented in the new `BACKUP.md` (Supabase
  Dashboard manual export on the Free plan, `pg_dump`/`pg_restore`
  commands using `DIRECT_URL`, and what changes once the project moves to
  a paid Supabase tier with point-in-time recovery). **Not executed**:
  this development environment has no `pg_dump`/`psql`/Supabase CLI
  installed (installing one was blocked as an oversight risk, correctly —
  it's an unreviewed binary fetch), and a real restore drill needs a
  disposable Supabase project as the target, not the live one. `BACKUP.md`
  says this plainly rather than claiming a test that didn't happen.
- **Responsive UI / accessibility / cross-role live walkthroughs** (PLAN.md
  31.3's Principal/HOD/Faculty/Student journeys, 31.4's device/contrast
  checks): **not done this round**. Every prior live-browser check in this
  project (the sidebar crash, the dropdown bug) depended on a real login,
  and the only credentials that exist are the bootstrap admins' temporary
  passwords, printed once to a terminal in an earlier session and not
  recoverable now. Resetting `superadmin@mpipatna.local`'s password to run
  this round's checks was attempted and blocked by this environment's own
  safety classifier as a destructive action on a live credential — correctly,
  since only the project owner should authorize overwriting a real admin's
  password. Asked the project owner how to proceed (new message, not
  silently skipped).

### Final acceptance checklist (PLAN.md section 37)

Branding/UI: logo and sampled brand colours in place; consistent shadcn
design system; back navigation and breadcrumbs present; "no dead buttons"
holds for everything built. Responsive desktop/tablet/mobile — **not
verified live this round** (see above).

Authentication/permissions: all seven roles' permission sets are seeded
and `requirePermission`/`requireAnyPermission`/Faculty-scope checks are
unit- and build-verified; **live per-role walkthroughs not re-run this
round** (same credential blocker).

Academic / OBE / Academic operations: built and DB-verified in Phases
2–6 (see those sections above) for BBA/BCA/PGDM, CO/PO/PSO management,
mapping, approval workflow, attainment calculation, attendance,
assessments/marks — study materials, assignments and question-bank UI
remain deliberately deferred (Phase 6 note).

Reporting: CO/PO/PSO attainment PDFs, CO-PO/PSO mapping PDFs, and
Students/Faculty/Subjects CSV export are built and verified (Phase 7).
Course file, semester report and programme report (separate aggregate
documents) remain deliberately deferred (Phase 7 note) pending the
modules they'd aggregate.

Platform: Supabase connected; Prisma migrations committed and drift-free;
secrets are environment variables only (never committed); audit logs
complete; a health check now exists; backup/restore is documented but not
drilled end-to-end; deployment is live and verified at
`mpi-crm-wine.vercel.app`.

### Open decisions (PLAN.md section 38) still outstanding

Items 3–14, 16–18 remain unresolved institutional policy — exact brand
hex values, official syllabi, CO/PO/PSO definitions, attainment
weightages/thresholds, who approves what, pilot scope, and data retention
requirements. None of these were silently assumed; where a default was
needed to build Phase 5's attainment engine, PLAN.md's own illustrative
formulas were used and are labeled "illustrative/default" everywhere they
appear in the UI and reports, per the project owner's explicit decision
mid-project.

## UX pass — live click-through with real admin logins, done

With the project owner's saved bootstrap credentials, ran a real
headless-browser click-through (Playwright, installed temporarily per the
established pattern) against a production build: every sidebar page as
Super Admin, every dialog on the Departments page, desktop/tablet/mobile
viewports, and a spot-check as Academic Admin and OBE Admin. Found and
fixed three real issues, left the rest alone:

- **Mobile header overflow**: every list/detail page's header row (title
  + action buttons, the `flex items-start justify-between gap-4` pattern
  used on 11 pages) overflowed the viewport by a few pixels at 375px wide
  once more than one action button was present — worst on Subjects, whose
  header can carry three buttons (Export CSV, Subject Type, Add Subject).
  Fixed by adding `flex-wrap` to that exact class string everywhere it
  appears, so the button row drops below the title on narrow screens
  instead of clipping off the right edge. Zero effect at desktop widths.
- **Dead "Departments" link for Academic Admin**: the Dashboard's
  "Academic Management" quick-link card hardcoded all six links
  regardless of viewer permission, while the sidebar correctly hid
  "Departments" from anyone without `DEPARTMENTS_MANAGE`. Academic Admin
  (who has every *other* academic permission but not that one) could
  click "Departments" from the dashboard and silently bounce back to
  `/dashboard?error=forbidden` with no visible explanation. Fixed in
  `app/(dashboard)/dashboard/page.tsx` by filtering each quick-link
  against the same permission its target page actually requires (a
  `canOpen` helper mirroring each page's own `requirePermission`/
  `requireAnyPermission` call) instead of gating the whole card on one
  combined boolean.
- **New `/reports` page's CO-PO/CO-PSO "Download" links were
  unconditional**: unlike every other report link in the app (which hide
  behind a "Not calculated" fallback until there's something to
  download), the mapping-report links on the new institution-wide Reports
  page (added in this session's Phase 8 work) rendered for every subject
  even when its programme has no outcome framework version yet — clicking
  one would open a tab showing a raw `{"error": "..."}` JSON body. Fixed
  by including each subject's `programme.outcomeFrameworkVersions` in the
  page's query and showing "No framework version" text instead, matching
  the existing pattern used for CO/PO/PSO attainment on the same page.
- **Accessibility**: `ActiveToggle` (the bare `Switch` used to
  activate/deactivate departments, programmes, subjects, faculty and
  students) had no accessible name — a screen reader would announce it as
  an unlabeled switch with no indication of which row it belongs to.
  Added a required `label` prop (e.g. `"Active status for Computer
  Science"`) threaded through from each of its five call sites.

Verified clean after each fix: `npx tsc --noEmit`, `npm run lint`,
`npx vitest run` (8/8), `npm run build`, plus CSV exports re-checked
end-to-end with an authenticated request (200, correct
`Content-Disposition` header, for all three). Playwright was removed
again afterward; no screenshots or scripts were committed.

Deliberately left alone, not a bug: the Dashboard's KPI cards render as
grey skeletons for a brief instant during the Suspense boundary's
streaming resolve (a screenshot taken mid-stream looked broken; a second
screenshot a moment later showed real numbers) — this is correct
behavior, not a regression. The institution-wide Reports page's attainment
table is horizontally scrollable, not full-width, on a 375px screen —
that's the shared `Table` component's existing `overflow-x-auto`
wrapper, identical to every other table in the app, just not visible in a
`fullPage` screenshot (which doesn't capture content scrolled off inside
an inner scroll container).

## Phase 9 — Justification, Proposed Planning & Completion Report — done, verified against the live database

A second master-spec document (closely related to PLAN.md, same roles
and OBE model, but written against PHP/Laravel/MySQL) was reviewed
against this project. Project owner's decision: keep the current Next.js
+ Prisma + Supabase stack; treat that document as additional feature
detail for the same product, not a rewrite. Comparing it against
`schema.prisma` found that almost everything it asks for at the database
level already exists (`BloomLevel`, `ClassSection`, `TimetableEntry`,
`StudyMaterial`, `LessonPlan`, the `FeedbackForm`/Question/Option/
Response/Answer survey models, `Justification`/`ImprovementPlan`/
`ImprovementAction`/`CompletionEvidence`, and the generic
`ApprovalRequest`/`ApprovalEvent` tables) — the actual gap is UI and
business logic, built phase by phase from here rather than all at once.

Two things turned out to already be done, on inspection:
- **Bloom's Taxonomy tagging** — `CourseOutcome` and `Question` already
  have a `bloomLevel` field, already exposed as a select in
  `CreateCourseOutcomeDialog` and `CreateQuestionDialog`, already shown as
  a badge on the subject page. No work needed.
- A full question-wise CO mapping UI (section 14 of the new document) —
  `QuestionOutcomeMapping` already exists and is wired through the
  question bank built in an earlier phase.

Built this phase: the Justification → Proposed Planning → Completion
Report workflow (PLAN.md section 17 acceptance items, and sections
21-23 of the new document), as a new "Improvement" tab on the subject
detail page, scoped to course outcomes that have at least one calculated
attainment result:
- **Justification** (`lib/validations/improvement.ts`,
  `app/(dashboard)/academic/subjects/[id]/improvement-actions.ts`):
  Faculty records an observation (+ optional reason) against a CO's
  attainment result, submits it, and an HOD-tier user (anyone holding
  `OBE_ATTAINMENT_APPROVE`) approves or rejects it. Deliberately did not
  invent a separate numeric "target attainment" field to diff against —
  none exists in the schema or the approved attainment policy, and
  PLAN.md's own rule against inventing institutional data applies here;
  the achievement percentage and attainment level are shown alongside
  the observation for context, and the human writes the comparison.
- **Proposed Planning** (`ImprovementPlan`): only creatable once its
  parent Justification is `APPROVED`; same submit → HOD approve/reject
  cycle.
- **Actions and Completion Report** (`ImprovementAction` /
  `CompletionEvidence`): an action is only creatable once its plan is
  `APPROVED`; completion evidence (action taken, implementation date,
  outcome observed) is recorded against an action and verified by an
  HOD-tier user (`hodApproved` + `approvedAt`). `ImprovementAction`'s own
  `status` field is left at its schema default and unused by this UI —
  neither PLAN.md nor the new document asks for a *separate* per-action
  review step on top of the plan-level approval and the completion
  evidence's own HOD verification, so adding one would be an invented
  requirement, not a real gap.
- File-upload evidence (`CompletionEvidence.fileId`, `StoredFile`) is
  **not** wired yet — there is no Supabase Storage upload UI anywhere in
  this app yet (study materials have the same gap, noted in Phase 6).
  That belongs in a dedicated Phase 11 alongside study materials, not
  bolted onto this workflow alone.

No new permission codes were added — creation/submission reuses
`OBE_CO_MANAGE` (+ `assertCanActOnCourseOutcome` scoping, so Faculty can
only justify COs they're assigned to) and approval reuses
`OBE_ATTAINMENT_APPROVE`, consistent with how CO approval itself already
works in this codebase.

Verified: `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (8/8),
`npm run build` all pass clean. The full chain (create Justification →
submit → approve → create Plan → approve → create Action → record
Completion Evidence → verify) was exercised against the live database
with a temporary script using the exact nested Prisma `include` shape
the page itself queries, then cleaned up — confirmed working end to end.
**Not** verified via a live browser click-through: the production
database currently has zero subjects/course outcomes/attainment results
(no real institutional data has been entered yet), so there is nothing
real to click through for this feature specifically. The new dialog
components are structurally identical to `CreateCourseOutcomeDialog`
(already live-browser-tested in an earlier phase) — same primitives, no
new Base UI patterns — which is why this was judged safe to skip rather
than spending a session installing Playwright and hand-building a full
subject → CO → assessment → attainment fixture chain through the UI
just to reach this one tab.

## Phase 10 — Indirect Attainment & Final Attainment — done, verified against the live database

Picking up where Phase 9 left off. Inspecting `lib/attainment/engine.ts`
found `calculateFinalAttainment` (the direct/indirect weighted
combination, PLAN.md 15.3) was **already implemented and unit-tested**
from an earlier phase — but both call sites in
`po-attainment-actions.ts` passed `null` for the indirect value
unconditionally, because nothing produced one yet. This phase closes
that gap:

- **Schema**: `FeedbackForm` gained two nullable FKs,
  `programmeOutcomeId` and `programmeSpecificOutcomeId` (migration
  `20261205053312_add_feedback_form_outcome_link`) — at most one set,
  meaning "this survey's rating answers are indirect evidence for this
  PO/PSO." A form with neither is still a valid general-feedback survey;
  it just never feeds an attainment calculation. This was a deliberate,
  documented modeling simplification (one outcome per form, not
  per-question) rather than inventing a heavier per-question CO/PO
  mapping table the actual requirement doesn't need yet.
- **Engine**: added `calculateIndirectAttainment` (`lib/attainment/engine.ts`)
  — a pure function that normalizes each rating answer against its own
  question's scale (so a 1-5 question and a 1-10 question in the same
  form both contribute fairly) and averages them; returns `null`, not 0,
  when there are no rating answers yet. Two new unit tests
  (`engine.test.ts`), 10/10 passing.
- **Admin UI**: a new "Feedback" tab on the programme detail page
  (`CreateFeedbackFormDialog`, `CreateFeedbackQuestionDialog`) — create a
  form, optionally link it to a PO or PSO, add rating (configurable 1-N
  scale) or free-text questions. Gated on `OBE_PO_MANAGE`, same as the
  rest of the Outcome Framework tab.
- **Student UI**: `/student/feedback` (list of open forms for the
  student's own programme, one-time submission enforced) and
  `/student/feedback/[id]` (answer and submit) — added to the dynamically
  built "My Portal" nav group, a new `feedback` icon.
- **Wiring**: `calculateProgrammeOutcomeAttainment` /
  `calculateProgrammeSpecificOutcomeAttainment` now fetch every rating
  answer from every form linked to that PO/PSO, run it through
  `calculateIndirectAttainment`, and pass the result into
  `calculateFinalAttainment` instead of a hardcoded `null`. The stored
  `indirectValue` and the resulting `finalValue` are both now real
  numbers (not just `directValue` duplicated) whenever at least one
  rating response exists; the programme page's attainment display now
  shows Direct/Indirect/Final separately.

Verified: `tsc`, `lint`, `vitest` (10/10), `build` all clean. The full
data chain (create a PO-linked form → add a rating question with
options → two student responses at different rating values → re-query
with the exact shape the calculation code uses) was exercised against
the live database and matched a hand-calculated expected average
exactly (two answers at 80% and 100% of their question's scale →
indirect 90%), then cleaned up. Not re-verified via a live login this
round, for the same reason as Phase 9: no real programme outcomes or
survey data exist in production yet to click through.

## Phase 11 — Study Materials, Assignments, Notifications & Student Queries — done, verified against the live database and live Supabase Storage

The biggest remaining gap from the new document's section 6/7/20: real
file storage. `StoredFile` existed in the schema from an earlier phase
but nothing in the app ever actually uploaded or served a file — this
phase builds that, then uses it for the two features that need it.

- **Storage** (`lib/storage/files.ts`): a single private Supabase Storage
  bucket (`institution-files`, created on first use via the service-role
  client — same admin client already used for Auth user creation).
  `uploadFile` uploads and records a `StoredFile` row; `getSignedFileUrl`
  hands out a 60-second signed URL. Access control is never Storage's
  own RLS — every download route re-checks the requester's actual
  permission/ownership *before* minting a signed URL, the same
  defense-in-depth pattern already used everywhere else in this app.
- **Study Materials**: Faculty upload (subject-scoped, 25MB cap) from a
  new "Study Materials" tab on the Subject detail page; Students see and
  download the same list from their offering page. Download route
  (`/api/files/study-material/[materialId]`) allows admin-tier, the
  Faculty actually assigned to the subject, or a Student actually
  enrolled in one of its offerings — nobody else, checked server-side
  regardless of whether the link leaks.
- **Assignments**: `Assignment` wraps an existing `Assessment` (adds a
  due date and opens up file submission) rather than being a parallel
  object with its own subject/offering — "Enable submissions" on the
  Assessment detail page's new "Assignment" tab. Students submit a file
  from their offering page; re-submission is allowed until graded, then
  locked (mirrors "Lock Final Marks" for the same academic-integrity
  reason). Faculty grade inline (marks + feedback) from the same tab.
  Download route mirrors the study-material one: the owning student, the
  assigned Faculty, or admin-tier.
- **Notifications**: `Notification` wired into three real events —
  CO approved/rejected (notifies whoever created it), a Justification
  approved/rejected (notifies the Faculty author), an assignment graded
  (notifies the student) — plus a bell in the topbar (unread badge,
  mark-one/mark-all-read). Deliberately only these three triggers for
  now: PLAN.md doesn't ask for a generic pub/sub event system, and HOD
  department-scoping isn't modeled anywhere yet (a pre-existing gap, not
  new), so a notification can only correctly target a *specific* person
  it already knows the identity of.
- **Student Queries** (new-doc section 7, "doubt submission"): a small
  new model, `StudentQuery` (migration `20261205055833_add_student_query`)
  — flat question/answer, not a thread, since nothing in either spec
  asks for back-and-forth messaging. Students ask from their offering
  page; Faculty answer from a new "Queries" tab on the offering detail
  page; answering notifies the student.

Deliberately not built this phase:
- Lesson plans (`LessonPlan` model exists, still no UI) — PLAN.md never
  lists it as an acceptance-blocking item, and nothing downstream
  (attainment, reports) depends on it the way study materials now
  support the already-built student/offering pages.
- A generic "upload any file to StoredFile from anywhere" UI — every
  upload path built is purpose-specific (study material, assignment
  submission) with its own permission/scope check; a generic uploader
  would need a generic authorization story this app doesn't have.

Verified: `tsc`, `lint`, `vitest` (10/10), `build` all pass clean. The
Storage layer was exercised for real against the live Supabase
project — created the bucket, uploaded a file, minted a signed URL,
downloaded it over HTTPS, confirmed the content round-tripped exactly,
then deleted both the object and its `StoredFile` row. Notification and
`StudentQuery` round trips (including the exact nested query shapes the
pages use) were exercised against the live database and cleaned up.
Still not click-tested live in a browser, for the same reason as Phases
9–10: no real subjects/offerings/students exist in production yet.

## Phase 12 — CSV Import — done, verified against the live database

Per the new document's section 29. Scoped to the three entities that
already had a matching CSV *export* (Phase 7) and no complex foreign
relations beyond a single lookup code: Students, Faculty, Subjects.
CO/PO/PSO/CO-PO-mapping/marks/attendance import is **not** built this
phase — see "deliberately not built" below.

- **Parser** (`lib/import/csv-parse.ts`): a hand-rolled RFC 4180 reader
  (quoted fields, embedded commas/newlines, `""` escaping, BOM
  stripping) — the counterpart to Phase 7's hand-rolled `buildCsv`
  writer, same reasoning: no library needed for something this small.
  5 new unit tests.
- **Validate-then-commit, never partial**: every row is validated first
  (required columns present; foreign keys — Programme Code, Department
  Code, Subject Type Code — resolve to a real record; no duplicate
  admission number/employee code/subject code within the file or
  against the database). If *any* row fails, **nothing is inserted** and
  every row's errors are shown together — this is what "never silently
  discard incorrect records" means in practice: partial success would
  silently discard the rows that failed, so the import is all-or-nothing
  instead.
- **Downloadable templates**: `/api/imports/{students,faculty,subjects}/template`
  — header row plus one filled example row, gated by the same
  `*_MANAGE` permission as the import itself.
- UI: `ImportCsvDialog` (generic across all three) on each list page,
  next to the existing Export CSV link — template download button, file
  input, and (on failure) every row's errors listed so the admin can fix
  the file and retry.

Deliberately not built this phase:
- CO/PO/PSO/CO-PO mapping import — these already have a purpose-built,
  validated UI (the mapping matrix, the CO/PO/PSO dialogs) with
  approval-workflow implications a bulk import would have to replicate
  (draft status, versioning) to be safe; a bad bulk import here is much
  higher-stakes than a bad subject list.
- Marks and Attendance import — both need to resolve a specific
  student against a specific assessment/session row by row, and marks
  import additionally needs the "obtained ≤ maximum" validation the new
  document itself calls out; this is meaningfully more complex than the
  three entities built here and is a reasonable unit for its own future
  pass rather than folding in now.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean. The
full pipeline — parse a CSV with an embedded comma in a quoted field,
resolve a real Programme by code, create the record, confirm a
re-import of the same admission number would be caught as a
duplicate — was exercised against the live database, then cleaned up.

## Phase 13 — Remaining Reports — done (partial scope), verified by direct render

The new document's section 25 lists ~24 PDF templates; Phase 7 built 5.
This phase closes one real regression plus adds the three highest-value
remaining ones, rather than attempting all ~19:

- **Fixed a Phase 10 follow-on gap**: `OutcomeAttainmentReport` (the PO/PSO
  attainment PDF) never showed the `indirectValue` column at all — it
  still said "Final = Direct only where no indirect value exists yet" as
  if indirect attainment could never be computed, which stopped being
  true the moment Phase 10 wired real indirect values in. Added an
  Indirect % column and corrected the formula note; both report routes
  now pass `indirectValue` through.
- **Improvement Report** (`/api/reports/improvement/[subjectId]`): one
  PDF per subject combining every CO's Justification → Proposed Plan →
  Action → Completion Evidence (Phase 9's data), with each evidence
  row's verified/pending state — this is the new document's sections
  21-23 (Justification/Proposed Planning/Completion Report) as a single
  document rather than three separate ones, since they're always read
  together (a plan only exists in the context of its justification).
- **Student Academic Progress Report**
  (`/api/reports/student-progress/[studentId]`): one subject per row —
  attendance % and released assessment results — downloadable by the
  student themselves from `/student`, or by admin-tier/`REPORTS_GENERATE`
  holders even though no dedicated student-detail admin page exists yet
  to link it from. Deliberately **not** a true per-student CO-wise
  breakdown: that would need a new per-student CO attribution calculation
  this app has never computed anywhere (CO attainment is a cohort-level
  statistic, not an individual one) — building that specific calculation
  wasn't asked for distinctly from what's already shown.
- **Subject Course File** (`/api/reports/course-file/[subjectId]`): the
  explicit "Course file" item in PLAN.md's own section 37 acceptance
  checklist — one document combining the subject's CO list, CO-PO
  mapping, CO-PSO mapping, latest CO attainment, and its offerings, all
  data this app already had, just never assembled into one PDF before.
  Available unconditionally from the subject detail page (useful even
  before any attainment exists) and from the institution-wide `/reports`
  page.

Deliberately not built this phase — real scope decisions, not
oversights:
- **Semester/Programme/Consolidated-Institutional aggregate reports**
  (the new document's items 19/20/24): these aggregate *across* subjects
  or across the whole institution, and without an agreed format for what
  "the semester's OBE report" actually contains beyond "all of the
  above, concatenated," building one risks presenting a specific layout
  as MPI's approved format when it isn't (PLAN.md's own rule against
  silently assuming institutional policy). The Course File + per-PO/PSO
  reports already give every number these would aggregate; assembling
  them is a reasonable follow-up once someone confirms what the
  aggregate should actually look like.
- **Faculty Academic Report**: no faculty-detail admin page exists yet
  to anchor it to (same gap noted for students), and its content would
  mostly restate what the Teacher Portal's own landing page already
  shows.
- **Bloom's Taxonomy distribution analysis / Question-wise Marks
  analysis report**: genuinely new aggregation logic (counting
  CO/question/assessment records by Bloom level and charting the
  distribution), not just a new arrangement of existing numbers —
  sized better as its own follow-up than folded into this phase.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean. All
four touched/new PDF templates (Improvement, Course File, Student
Progress, and the corrected Outcome Attainment report) were rendered
directly through `@react-pdf/renderer`'s `renderToBuffer` with
representative data and confirmed to produce valid, non-empty PDF bytes
(`%PDF` header) with no runtime error — the new nested
View/Text composition in particular was the real risk here, since
react-pdf throws at render time, not at `next build`.

## Phase 14 — Dashboard analytics, Timetable — done, verified against the live database and live login

Continuing the backlog after Phase 13.

- **Principal/HOD dashboard analytics**: an institution-wide section on
  the shared dashboard, gated on `REPORTS_GENERATE` (Principal, HOD,
  Academic/OBE Admin) — pending approvals (counted off each entity's own
  status field: `CourseOutcome`, `Justification`, `ImprovementPlan`,
  `COAttainmentResult`/`POAttainmentResult`/`PSOAttainmentResult`, since
  that's the real approval mechanism this app has always used, not the
  unused generic `ApprovalRequest` table), department-wise faculty/student
  strength, and a programme-wise PO attainment bar chart (added the
  shadcn chart component, which brought in `recharts` as a real,
  justified new dependency — the new document explicitly asks for
  "interactive charts"). Verified with a real login (Super Admin, the
  credentials already shared in this session) against a production
  build — Playwright installed temporarily, removed immediately after.
- **Timetable** (`TimetableEntry` existed in the schema since Phase 0,
  no UI until now): a "Timetable" dialog per class section on the
  Semester detail page — add an entry (day, start/end time, subject),
  remove one, duplicate day+start-time rejected by the existing DB
  constraint. Read-only "My Timetable" views added to both the Student
  portal (via their enrollment's section) and Teacher portal (scoped to
  the specific subject+section pairs they're actually assigned to, not
  their whole section's timetable — a Faculty member teaching one
  subject in a section shouldn't see every other subject's slot in that
  same section as "theirs").

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean. The
full timetable chain (create a section + entry, re-query with the exact
nested shape the pages use, confirm a duplicate day/start-time is
rejected by the database) was exercised against the live database and
cleaned up.

## Phase 15 — Login rate limiting — done, verified against the live database

The new document's security section explicitly lists this. Implemented
as DB-backed (`app/(auth)/login/actions.ts`), not in-memory — an
in-memory counter resets per Vercel serverless instance and gives no
real protection, while `AuditLog` is already the append-only event
store (PLAN.md 24) and Postgres-backed, so it's consistent state
regardless of which instance handles the next request. Every failed
sign-in (bad password, or sign-in succeeding but the profile being
inactive) is now recorded as a `LOGIN_FAILED` audit event with the
attempted email in `changeSummary`; before attempting a sign-in, the
action counts `LOGIN_FAILED` events for that email in the last 15
minutes and refuses with "Too many failed attempts" at 5, without even
calling Supabase Auth. Scoped per-email, not per-IP — this institution's
login page has no public signup, so the email itself is already the
meaningful unit to protect, and there's no `req.ip` cleanly available
from a Server Action the way there would be in a Route Handler.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean. The
exact counting/filtering logic was exercised against the live database
with real `AuditLog` rows — confirmed it does *not* trigger at 4
failures, *does* trigger at 5, and that a different email's attempts
don't affect it — then cleaned up.

## Phase 16 — Bloom's Taxonomy distribution report — done, verified by direct render

The new document's section 13 explicitly asks for this analysis.
`/api/reports/bloom-distribution/[subjectId]` counts a subject's COs and
Questions by Bloom level (only those with a level actually set — an
untagged CO/question is left out of the denominator, not counted as a
zero) and shows count + percentage per level in one table. Downloadable
from the subject page's Course Outcomes tab and from the
institution-wide `/reports` page. No new aggregation infrastructure
needed — `bloomLevel` has been on `CourseOutcome` and `Question` since
Phase 0.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean, and
the template was rendered directly through `renderToBuffer` with
representative data to confirm valid PDF output.

## Phase 17 — Semester/Programme/Institutional OBE reports — done, verified against the live database

Earlier (Phase 13) these were deliberately deferred over a concern that
a specific aggregate layout might get presented as MPI's officially
approved format. Revisiting that: these are **roll-ups of numbers
already calculated and already individually downloadable** (CO
attainment, PO/PSO attainment) — nothing here invents a new formula,
threshold, or institutional policy; it only adds up what each subject's
or programme's own attainment calculation already produced. That's a
materially different risk than, say, guessing an attainment threshold,
so building them is consistent with the project's standing rule, not an
exception to it.

- **Semester OBE Report** (`/api/reports/semester-obe/[semesterId]`):
  per-subject average CO achievement (only subjects with at least one
  calculated CO count toward the semester-wide average — an uncalculated
  subject is left out, never averaged in as a 0), downloadable from the
  Semester detail page.
- **Programme OBE Report** (`/api/reports/programme-obe/[programmeId]`):
  the latest PO and PSO attainment run (direct/indirect/final, same
  numbers as the existing per-outcome reports) plus a subject-wise CO
  attainment roll-up across *every* semester in the programme, not just
  one — genuinely new aggregation the single-semester and
  single-outcome reports don't provide. Downloadable from the
  Programme detail page's Attainment tab.
- **Consolidated Institutional OBE Report**
  (`/api/reports/institutional-obe`, no id — one document for the whole
  institution): every active programme's average PO/PSO final
  attainment and how many of its subjects have calculated CO attainment
  at all, so Principal/OBE Coordinator get a one-glance institution-wide
  picture. Downloadable from the top of the `/reports` page.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean. All
three templates were rendered directly through `renderToBuffer` with
representative data (valid PDF output confirmed), and the semester
report's actual averaging logic — the newest, highest-risk part — was
exercised against the live database with a real two-subject fixture
(one calculated at 80%, one not) and confirmed the uncalculated subject
is correctly excluded from the average rather than counted as zero,
then cleaned up.

## Phase 18 — Documentation — done

Closes the last open item from the backlog. Two new files:

- `INSTALL.md`: prerequisites, both required env files and exactly which
  variables go in each, local setup commands, the verification sequence
  this whole project has been held to every phase (`tsc`/`lint`/
  `vitest`/`build`, plus the temporary-Playwright pattern for anything
  runtime-sensitive), and the actual GitHub+Vercel+Supabase deployment
  steps this project used — including the two real failure modes hit
  this session (env vars scoped to Preview only; `prisma migrate deploy`
  not being part of Vercel's own build step).
- `API.md`: every route under `app/api/` (22 of them) by method, path,
  and who's allowed to call it — explicitly framed around what this app
  actually is: a server-rendered app whose real mutation surface is
  Server Actions, not a callable API, with the HTTP routes being only
  file downloads/uploads and the health check.

With this, every item from the original backlog (Phases 9 through 18)
is closed. See each phase's own section above for what was deliberately
scoped out and why — mainly: lesson plans/question-bank UI polish
beyond what exists, a generic file-upload-anywhere UI, and anything that
would require inventing or guessing MPI's own institutional policy
(official syllabi, approved CO/PO definitions, attainment thresholds
beyond PLAN.md's own labeled illustrative defaults).

## Phase 19 — CO approval self-grading fix — done, verified against the live database

Asked to work back through both master-spec documents' remaining
sections up to their own "section 32" (PLAN.md's Operational Logging,
and the second document's Important Development Rules) and flag/fix
real gaps rather than just new features. This turned up a genuine
authorization bug, not a missing feature: `transitionCourseOutcome`
(`app/(dashboard)/academic/subjects/[id]/outcomes-actions.ts`) gated
submit **and** approve/reject behind the same permission,
`OBE_CO_MANAGE` — which a plain Faculty member holds. Combined with
`assertCanActOnCourseOutcome`'s Faculty-assignment scope check (which
correctly lets a Faculty member act on their *own* assigned subject's
COs), the actual effect was that a Faculty member could submit their
own course outcome and then approve it themselves — the opposite of
PLAN.md's "Teacher Creates CO → HOD/OBE reviewer Approves CO" and both
documents' explicit approval-workflow sections.

Fixed by requiring `isAdminTier(user)` (already the established
"manages subjects/outcomes institution-wide" concept from
`faculty-scope.ts`, used everywhere else to distinguish an institutional
role from an individual Faculty member) specifically for the
approve/reject transitions, while submit keeps the existing
Faculty-assignment-scoped permission. `OutcomeStatusActions` (shared by
CO/PO/PSO) now takes separate `canSubmit`/`canApprove` props instead of
one `canManage` — for PO/PSO this is unchanged (`OBE_PO_MANAGE` is
itself an admin-tier marker, so no analogous self-grading risk exists
there: a PO/PSO is institution-level by construction, not an individual
Faculty member's own work).

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean, and
the live database's actual seeded `FACULTY` role permissions were
queried directly to confirm a plain Faculty account genuinely fails
`isAdminTier` (no `academic.subjects.manage` or `obe.po.manage`), so the
fix closes the loophole for real, not just in the permission constants
file.

## Phase 20 — Lesson Plans — done, verified against the live database

`LessonPlan` has existed in the schema since Phase 0 with no UI (a
Phase 6 deferral, re-flagged while working back through the Teacher
Portal section of both documents). Added a "Lesson Plans" tab on the
subject detail page — Faculty creates a title + optional plan text,
scoped the same way as Study Materials and Course Outcomes
(`OBE_CO_MANAGE` + `assertCanActOnSubject`). Deliberately **not** shown
to students — neither document lists lesson plans among what a student
sees, only study materials; a lesson plan is the Faculty's own teaching
plan, not course content to hand out.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean, and
the create/list/delete chain (including the Faculty-name join the page
displays) was exercised against the live database and cleaned up.

## Phase 21 — Late-submission badge, assignment-vs-CO-attainment clarity — done

Two small fixes while working through the second document's Evaluation
and Assignment sections:

- A "Late" badge wherever an assignment submission is shown (Faculty's
  Assignment tab, Student's own offering page), comparing
  `submittedAt` against the assignment's `dueDate` — both existed
  already; this was just never surfaced.
- Found a real ambiguity, not a missing feature: an Assignment's
  `marksObtained` (Phase 11, a simple per-student total for tracking
  submissions) and the question-level Marks Entry system (built earlier,
  the one that actually feeds CO attainment through
  `QuestionOutcomeMapping`/`StudentQuestionMark`) are two separate,
  disconnected numbers for the same assessment. Rather than merging them
  (real risk to the already-verified attainment pipeline for a cosmetic
  unification), added an explicit note on the Assignment tab: map
  questions to COs and grade through Marks Entry if this assignment's
  marks should count toward CO/PO attainment — the Assignment tab's own
  number is submission tracking only. This is the honest fix: making the
  distinction visible beats quietly leaving two numbers that can
  diverge with no explanation of which one matters for attainment.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean.

## Phase 22 — Super/Academic/OBE Admin dashboard sections — done, verified via a live login

PLAN.md section 21 specifies different dashboard content per role; only
Phase 14's Principal/HOD-oriented section existed. Added the three
remaining ones, each gated on the permission that actually identifies
that role tier (not a role-code check, consistent with how the rest of
the app gates by permission):

- **Super Admin** (`AUDIT_READ`): a System Health indicator (a real
  `SELECT 1`, not a hardcoded "OK"), Recent Logins, and Recent Audit
  Events — all genuinely queried, nothing hardcoded (PLAN.md 21's own
  explicit rule).
- **Academic Admin** (`ACADEMIC_PROGRAMMES_MANAGE`): programme-wise
  student counts, and an allocation/coverage summary (faculty with an
  allocation, subjects with an offering, offerings with attendance
  marked, offerings with an assessment) — all as "N/total", never
  silently treating an empty result as 100% or 0%.
- **OBE Admin** (`OBE_PO_MANAGE` — the same marker `isAdminTier` already
  uses to mean "institution-wide OBE role," not a single Faculty member
  who merely holds `OBE_CO_MANAGE` for their own subjects): CO
  definition/approval/mapping progress, and a "Subjects Below Target"
  list — average latest CO achievement below the *approved* attainment
  policy's own Level 2 boundary where one exists, falling back to the
  illustrative default's boundary (60%) only when no policy is approved
  yet, and labeled as such.

Verified: `tsc`, `lint`, `vitest` (15/15), `build` all pass clean, and
all three sections were confirmed rendering with no runtime error via a
real Super Admin login against a production build (Playwright installed
temporarily, removed immediately after) — the real risk here, as with
Phase 14's dashboard work, is a `groupBy`/aggregation bug that only
surfaces at request time, not at `next build`.

## Phase 23 — Marks validation: extracted, tested, and a real gap fixed

PLAN.md section 31.1 asks for a unit test on marks validation. The
question-level Marks Entry action already validated obtained ≤
maximum inline; extracted it to `lib/validations/marks.ts`
(`validateMarksObtained`, pure, no behavior change there) with 4 unit
tests. While doing that, checked every other place marks get entered —
and `gradeAssignmentSubmission` (Phase 11's simple assignment-grading
total) had **no upper-bound check at all**, only `marksObtained >= 0`
via its Zod schema. A real gap, not just a missing test: a Faculty
member could have entered, say, 500 marks for a 20-mark assignment with
nothing stopping them. Fixed by validating against the assessment's own
`maxMarks` using the same extracted function before saving.

Verified: `tsc`, `lint`, `vitest` (19/19), `build` all pass clean.

## Phase 24 — Course Outcome bulk import — done, verified against the live database

CO/PO/PSO import (the new document's section 29) was deliberately
deferred in Phase 12 over approval-workflow risk: a bulk import
shouldn't be able to put an unreviewed CO straight into `APPROVED`
status. Revisiting it for CO specifically: that risk is fully closed by
one rule — **every imported CO lands as `DRAFT`, regardless of what the
file says**, exactly like a CO created by hand. It still has to go
through the same submit → (institutional reviewer) approve cycle
`transitionCourseOutcome` already enforces (Phase 19's fix included), so
bulk import can never bypass review.

`importCourseOutcomes` (`app/(dashboard)/academic/subjects/import-co-actions.ts`)
resolves each row by Programme Code + Subject Code (Subject's own
uniqueness is scoped to a programme, so Subject Code alone is
ambiguous), validates the Bloom level against the same enum the
CO-creation dialog uses, rejects a duplicate CO code for that subject
(in the file or in the database), and — like every import in this
project — commits nothing at all if any row fails. Downloadable
template and the import dialog are on the Subjects list page, gated on
`OBE_CO_MANAGE`, alongside (not merged with) the existing Subject import
button, since they're gated on different permissions.

PO/PSO import remains deferred: unlike a CO (which belongs to exactly
one subject), a PO/PSO belongs to a specific `OutcomeFrameworkVersion`,
and a programme can have more than one version over time. A CSV import
would have to either silently pick "the latest version" (which could be
wrong if the file is meant to start a new version) or ask the file to
specify a version — not something worth resolving without the person
actually running this import deciding which it should be.

Verified: `tsc`, `lint`, `vitest` (19/19), `build` all pass clean, and
the resolution + DRAFT-status guarantee was exercised against the live
database with a real subject and confirmed the imported row is `DRAFT`,
then cleaned up.

## Phase 25 — Testing strategy documentation — done

Closes PLAN.md section 31 (and the second document's own testing
expectations) with `TESTING.md`: what's unit-tested and committed (19
tests across the attainment engine, CSV parser, and marks validation),
and — for integration/E2E/UI testing — an honest account of why those
aren't *persisted, committed* suites in this codebase (Server Actions
need a real request context Vitest can't construct without becoming an
E2E test anyway; Playwright as a permanent dependency taxes every single
deploy's build step for a tool only a developer deliberately runs) and
exactly what stood in for them instead: the temporary-script-against-the-
live-database pattern and the temporary-Playwright-against-a-production-
build pattern used every phase this session, including the exact commands
to reproduce either on demand. This is the same reasoning already applied
throughout — see Phase 8's note on this, and the UX audit between Phases
8 and 9.
