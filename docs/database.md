# Database

PostgreSQL via Supabase, modeled with Prisma (`prisma/schema.prisma`).
Design rules are documented in the comment block at the top of that file —
UUID primary keys, `createdAt`/`updatedAt` everywhere, `Decimal` (never
`Float`) for marks/percentages, configurable classification as its own
table rather than a hardcoded enum (subject types, attendance states,
assessment categories, attainment policy), and append-only audit logging.

## Model groups (PLAN.md section 25.1)

| Group | Status |
|---|---|
| Identity & permissions | **Built + wired to UI** |
| Institution & academics | `Institution` built + wired; `Department`, `AcademicYear`, `Programme`, `Subject`, etc. modeled, no UI yet (Phase 2) |
| OBE framework | Modeled, no UI yet (Phase 3) |
| Assessment | Modeled, no UI yet (Phase 4) |
| Attendance & learning | Modeled, no UI yet (Phase 4) |
| Attainment engine | Modeled, no UI yet (Phase 5) |
| Feedback | Modeled, no UI yet (Phase 6) |
| Improvement & approvals | Modeled, no UI yet (Phase 5/7) |
| Platform (notifications, files, reports, audit, settings) | `AuditLog` built + wired; rest modeled, no UI yet |

"Modeled" means the Prisma models and relations exist and `prisma validate`
passes — nothing has been invented about MPI's actual syllabus, CO/PO
definitions or attainment policy (PLAN.md section 38).

## Deliberate design calls worth knowing about

- **`ApprovableEntityType` + `entityId` string on `ApprovalRequest`**: an
  explicit enum instead of a database foreign key, because the approval
  workflow spans many unrelated tables. The application layer, not
  Postgres, is responsible for resolving `entityId` against the table
  named by `entityType`.
- **`AttainmentPolicyVersion.config` is a `Json` column**: the actual
  thresholds/weights/rounding rules are MPI policy, not something this
  codebase should bake into columns ahead of approval.
- **Mapping strength (`COPOMap.strength`, `COPSOMap.strength`) is a plain
  `Int`**, validated as 0–3 by the application (zod), not a database CHECK
  constraint.

## Migrations

- `npx prisma migrate dev --name <description>` for development.
- `npx prisma migrate deploy` for deployment — **never** `prisma db push`
  as the production schema process (PLAN.md 25.4).
- Migration files are committed to `prisma/migrations/` once generated —
  none exist yet (see PROGRESS.md: blocked on live Supabase credentials).

## Seeding

`npx prisma db seed` runs `prisma/seed.ts` — upserts permissions/roles,
wires `RolePermission`, and creates the three bootstrap admin accounts
(skips any that already exist by email). Prisma 7 no longer auto-runs seed
after `migrate dev`; run it explicitly.
