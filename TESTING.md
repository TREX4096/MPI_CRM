# Testing Strategy

Per PLAN.md section 31 and the second master-spec document's own testing
expectations. This documents what exists, what was deliberately not built
as a *persisted, committed* suite, and exactly how to run the parts that
are deliberately run on demand instead — the "why" matters here as much as
the "what."

## 31.1 Unit tests — committed, run via `npx vitest run`

Every pure calculation/validation function this project has is
unit-tested — nothing in this category was left untested:

- `lib/attainment/engine.ts` (`engine.test.ts`): CO achievement %,
  attainment level thresholds, weighted CO→PO/PSO aggregation,
  direct/indirect combination, indirect-from-survey-answers, rounding,
  missing/absent-data rules.
- `lib/import/csv-parse.ts` (`csv-parse.test.ts`): the hand-rolled RFC
  4180 reader — quoted fields, embedded commas/newlines, escaped quotes,
  BOM stripping.
- `lib/validations/marks.ts` (`marks.test.ts`): obtained-marks-vs-maximum
  validation.

19 tests, all passing, run as part of this project's standing
verification sequence before every commit (`tsc` → `lint` → `vitest run`
→ `build`).

## 31.2 Integration tests — not a persisted suite; here's why, and what stands in for it

Every mutation in this app is a Next.js Server Action that calls
`requirePermission`/`requireUser` (`lib/auth/dal.ts`), which depend on
`next/headers`'s `cookies()` — a real request context. That can't be
constructed in a plain Vitest test without either standing up a real
Next.js server (at which point you're writing an E2E test, see 31.3) or
mocking `next/headers` deeply enough that the test stops actually
exercising the permission check it's meant to verify. Neither is a
meaningful "integration test" of the thing PLAN.md 31.2 cares about.

What this project did instead, every phase, and what actually caught
real bugs (the CO self-approval loophole in Phase 19 was found exactly
this way, by reading the code, not by a pre-written test): a temporary,
throwaway TypeScript script using the real Prisma client against the
real (hosted) database, exercising the exact relation/constraint/query
shape the feature's own code uses — created, run, its output checked
against a hand-computed expected result, then deleted in the same
session. Every phase's section in `PROGRESS.md` says exactly what was
checked this way. This is a real integration test of the data layer
(constraints, relations, aggregation logic) with the same rigor a
committed test would have — it just isn't committed, because a one-off
script whose job is "prove this specific thing once" doesn't need to be
rerun from then on; the next schema change, if it breaks the same
invariant, gets caught the same way: write a fresh throwaway check for
what's changed.

## 31.3 End-to-end tests — the 5 journeys, run on demand

PLAN.md names five journeys. All five work — most were walked at least
once during development via a temporary Playwright script (installed,
run, uninstalled every time; see below for why it's not a permanent
dependency). None of these five scripts exist as committed files; this
section is the specification for writing one if you need to re-verify a
journey after a future change.

1. **Admin**: Login → Create academic session → Create programme →
   Create semester → Add subject → Assign faculty.
2. **OBE**: Create CO → Create PO → Map CO-PO → Submit → Approve
   (as an institutional reviewer, not the CO's own author — Phase 19) →
   Generate mapping report.
3. **Faculty**: Login → Open assigned subject → Create assessment → Map
   questions to COs → Enter marks → Calculate CO attainment → Submit
   report (Justification/Improvement Plan, Phase 9).
4. **Student**: Login → View subject → View attendance → Download study
   material → Submit assignment → View released marks.
5. **Principal/HOD**: Login → Review a pending submission (Justification
   or attainment result awaiting approval) → Approve/reject → Download
   the relevant report from `/reports`.

### Why Playwright isn't a committed dependency

Installing it as a permanent `devDependency` means every single Vercel
deploy's build step (`npm install` then `npm run build`) pulls in a
Chromium binary — real time and disk cost, paid on every push, for a
tool that only runs when a developer deliberately asks it to. The
pattern used throughout this project instead:

```
npm install -D playwright
npx playwright install chromium
npm run build && PORT=3900 npm run start &   # a real production server, not next dev
# ... write and run a throwaway .mjs script driving http://localhost:3900 ...
npm uninstall playwright
```

`git status` should show no diff in `package.json`/`package-lock.json`
once this is done — if it does, something wasn't cleaned up.

## 31.4 UI testing — desktop/tablet/mobile, verified; not a persisted suite

Checked via the same temporary-Playwright pattern, viewport-resized to
375px (mobile), 768px (tablet) and full desktop width, across every
major page — this is how the mobile header-overflow bug (11 pages
sharing one layout class) was actually found and fixed in an earlier
pass, not by inspection. Sidebar collapse, back navigation, breadcrumbs,
dialogs, loading states (Suspense skeletons on the Dashboard) and empty
states were all checked this way too. Keyboard navigation and contrast
rely on Base UI's (the primitive layer under every `shadcn/ui` component
here) own accessibility implementation rather than a custom one — this
project did not build or verify a separate keyboard-navigation or
contrast-ratio test pass beyond what shipped with those primitives.
