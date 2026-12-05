# API Reference

This app is a server-rendered Next.js app, not a REST API product — almost
every mutation happens through a Server Action called directly from a page,
not through a fetchable endpoint. The routes below are the actual HTTP
surface: file downloads (PDF reports, CSV exports/import templates), file
serving, and the health check. There is no public/token-based API; every
route other than `/api/health` requires the caller's existing browser
session (the same Supabase Auth cookie the rest of the app uses) and is
gated by the same permission checks as the equivalent page — see
`lib/auth/dal.ts` and `lib/permissions/constants.ts`.

All report/export routes stream their file directly (`Content-Disposition:
attachment`); none return JSON on success. On failure they return
`{ "error": string }` with an appropriate status code (403/404).

## Health

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | None (public) | Liveness/readiness check — runs `SELECT 1` against the database. |

## Reports (PDF)

All gated by the relevant OBE/academic permission, **or** `REPORTS_GENERATE`
(Principal, HOD, Academic/OBE Admin) which bypasses the per-subject/offering
Faculty-assignment scope check — see each route's own `assertCanActOn*` call.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/reports/co-attainment/[subjectId]` | CO direct attainment for one subject. |
| GET | `/api/reports/po-attainment/[programmeId]` | PO attainment (latest run) for one programme. |
| GET | `/api/reports/pso-attainment/[programmeId]` | PSO attainment (latest run) for one programme. |
| GET | `/api/reports/co-po-mapping/[subjectId]?kind=PO\|PSO` | CO-PO or CO-PSO mapping matrix for one subject. |
| GET | `/api/reports/assessment-marks/[assessmentId]` | Per-student, per-question marks for one assessment. |
| GET | `/api/reports/attendance/[offeringId]` | Per-student attendance for one subject offering. |
| GET | `/api/reports/improvement/[subjectId]` | Justification → Proposed Plan → Action → Completion Evidence for one subject. |
| GET | `/api/reports/course-file/[subjectId]` | Subject Course File: COs, CO-PO/PSO mapping, latest attainment, offerings. |
| GET | `/api/reports/bloom-distribution/[subjectId]` | Bloom's Taxonomy distribution of a subject's COs and questions. |
| GET | `/api/reports/student-progress/[studentId]` | Per-subject attendance % and released results for one student. Also open to the student themselves. |
| GET | `/api/reports/semester-obe/[semesterId]` | Subject-wise CO attainment roll-up for one semester. |
| GET | `/api/reports/programme-obe/[programmeId]` | PO/PSO attainment + programme-wide subject roll-up. |
| GET | `/api/reports/institutional-obe` | Every active programme's PO/PSO attainment + CO-attainment coverage, one document. |

## Exports (CSV)

Admin-only (`*_MANAGE` permission for that entity).

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/exports/students` | All students as CSV. |
| GET | `/api/exports/faculty` | All faculty as CSV. |
| GET | `/api/exports/subjects` | All subjects as CSV. |

## Import templates (CSV)

Same permission as the matching export. The actual import is a Server
Action (`importStudents`/`importFaculty`/`importSubjects`), not a route —
these only serve the blank template file.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/imports/students/template` | Blank CSV template for student import. |
| GET | `/api/imports/faculty/template` | Blank CSV template for faculty import. |
| GET | `/api/imports/subjects/template` | Blank CSV template for subject import. |

## Files

Every uploaded file lives in a private Supabase Storage bucket
(`institution-files`) and is never served from a public URL — these routes
check the requester's actual permission/ownership, then redirect (302) to a
60-second signed URL (`lib/storage/files.ts`).

| Method | Path | Who can access |
|---|---|---|
| GET | `/api/files/study-material/[materialId]` | Admin-tier; the Faculty assigned to the subject; a Student enrolled in one of its offerings. |
| GET | `/api/files/assignment-submission/[submissionId]` | Admin-tier; the Faculty assigned to that offering; the Student who submitted it. |

## Everything else

Every other feature in the app (creating a department, marking attendance,
calculating attainment, submitting feedback, grading an assignment, …) is a
Next.js Server Action, co-located with the page that calls it (e.g.
`app/(dashboard)/academic/subjects/[id]/outcomes-actions.ts`). These are not
separately callable HTTP endpoints — they only run in response to a form
submission from the corresponding page, and go through the same
`requirePermission`/`requireAnyPermission` check as that page itself.
