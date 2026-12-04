# Roles and Permissions

Permission-based access control (PLAN.md section 5): every protected server
action / route handler checks a specific permission code, never just a role
name or a hidden menu item.

## How it fits together

`Role` —< `RolePermission` >— `Permission`, and a user holds roles via
`UserRoleAssignment` (optionally scoped to a `Department`, for HOD/Faculty
later). `lib/auth/dal.ts` resolves the signed-in Supabase user to their
`UserProfile`, collects every permission code across all of their role
assignments, and `requirePermission(code)` redirects if it's missing.

## Permission codes

Canonical list: `lib/permissions/constants.ts` (`PERMISSIONS`). Examples in
use today: `institution.manage`, `users.read`, `users.create`, `audit.read`.
The full set from PLAN.md section 5.3 is defined there even though most
aren't checked anywhere yet — they belong to features later phases build.

## Bootstrap roles (seeded by `prisma/seed.ts`)

| Role | Code | Starts with |
|---|---|---|
| Super Admin | `SUPER_ADMIN` | every permission |
| Academic Admin | `ACADEMIC_ADMIN` | academic/faculty/student management, reports |
| OBE Admin | `OBE_ADMIN` | CO/PO/mapping/attainment management, reports |
| Principal | `PRINCIPAL` | reports, audit read (not yet assigned to anyone) |
| HOD | `HOD` | department-scoped review/approval (not yet assigned) |
| Faculty | `FACULTY` | attendance, assessment, marks (not yet assigned) |
| Student | `STUDENT` | no admin permissions (not yet assigned) |

`ROLE_PERMISSION_SEED` in `lib/permissions/constants.ts` is the source of
truth for what each role starts with — edit it and re-run `prisma db seed`
to adjust (it's an upsert, safe to re-run).

## Adding a new protected feature

1. Add the permission code to `PERMISSIONS` in `lib/permissions/constants.ts`.
2. Add it to the relevant role(s) in `ROLE_PERMISSION_SEED`.
3. Re-run `npx prisma db seed`.
4. Call `await requirePermission(PERMISSIONS.YOUR_CODE)` at the top of the
   page/action/route handler — not just in the nav filter.
5. If it should appear in the sidebar, add an entry to `NAV_ITEMS` in
   `lib/permissions/nav.ts` with that `permission`.
