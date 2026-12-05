import { Suspense } from "react";
import Link from "next/link";
import { requireUser, getPermissionCodes, getRoleCodes } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS, ROLE_CODES, type PermissionCode } from "@/lib/permissions/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { AttainmentBarChart } from "@/components/academic/attainment-bar-chart";

export const metadata = { title: "Dashboard | MPI ERP" };

async function KpiCards() {
  const [adminCount, departmentCount, programmeCount, facultyCount, studentCount, institution] =
    await Promise.all([
      prisma.userProfile.count(),
      prisma.department.count(),
      prisma.programme.count({ where: { isActive: true } }),
      prisma.faculty.count({ where: { isActive: true } }),
      prisma.student.count({ where: { isActive: true } }),
      prisma.institution.findFirst(),
    ]);

  const cards = [
    { label: "Institution profile", value: institution ? "Configured" : "Not set up" },
    { label: "Departments", value: departmentCount },
    { label: "Active programmes", value: programmeCount },
    { label: "Faculty", value: facultyCount },
    { label: "Students", value: studentCount },
    { label: "Platform users", value: adminCount },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardHeader className="pb-2">
            <CardDescription>{card.label}</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">{card.value}</CardTitle>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

/**
 * Institution-wide view for Principal/HOD/OBE-/Academic-Admin -- anyone
 * holding REPORTS_GENERATE (PLAN.md section 26's Principal/HOD dashboard
 * sections). Pending approvals are counted off each entity's own status
 * field, not the unused generic ApprovalRequest table -- this app's
 * approval workflow has always lived on CourseOutcome.status,
 * Justification.status etc. directly (see faculty-scope.ts's doc
 * comments), so that's the single source of truth to count against.
 */
async function InstitutionalOverview() {
  const [
    pendingCOs,
    pendingJustifications,
    pendingPlans,
    pendingCoAttainment,
    pendingPoAttainment,
    pendingPsoAttainment,
    programmes,
    poResults,
    departments,
  ] = await Promise.all([
    prisma.courseOutcome.count({ where: { status: "SUBMITTED" } }),
    prisma.justification.count({ where: { status: "SUBMITTED" } }),
    prisma.improvementPlan.count({ where: { status: "SUBMITTED" } }),
    prisma.cOAttainmentResult.count({ where: { approvalState: "PENDING" } }),
    prisma.pOAttainmentResult.count({ where: { approvalState: "PENDING" } }),
    prisma.pSOAttainmentResult.count({ where: { approvalState: "PENDING" } }),
    prisma.programme.findMany({ where: { isActive: true }, select: { id: true, name: true } }),
    prisma.pOAttainmentResult.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.department.findMany({
      where: { isActive: true },
      include: { _count: { select: { faculty: { where: { isActive: true } } } } },
    }),
  ]);

  const studentCountsByDept = await prisma.student.groupBy({
    by: ["programmeId"],
    where: { isActive: true },
    _count: { _all: true },
  });
  const programmeToDept = await prisma.programme.findMany({ select: { id: true, departmentId: true } });
  const studentCountByDeptId = new Map<string, number>();
  for (const row of studentCountsByDept) {
    const deptId = programmeToDept.find((p) => p.id === row.programmeId)?.departmentId;
    if (deptId) studentCountByDeptId.set(deptId, (studentCountByDeptId.get(deptId) ?? 0) + row._count._all);
  }

  const latestRunIdByProgramme = new Map<string, string>();
  for (const result of poResults) {
    if (!latestRunIdByProgramme.has(result.programmeId)) {
      latestRunIdByProgramme.set(result.programmeId, result.runId);
    }
  }
  const chartData = programmes
    .map((p) => {
      const runId = latestRunIdByProgramme.get(p.id);
      if (!runId) return null;
      const results = poResults.filter((r) => r.programmeId === p.id && r.runId === runId);
      if (results.length === 0) return null;
      const average = results.reduce((sum, r) => sum + Number(r.finalValue), 0) / results.length;
      return { programme: p.name, attainment: Math.round(average * 100) / 100 };
    })
    .filter((row): row is { programme: string; attainment: number } => row !== null);

  const totalPending =
    pendingCOs + pendingJustifications + pendingPlans + pendingCoAttainment + pendingPoAttainment + pendingPsoAttainment;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pending Approvals</CardTitle>
          <CardDescription>Across the whole institution, awaiting your review.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          {totalPending === 0 ? (
            <p className="text-muted-foreground">Nothing pending.</p>
          ) : (
            <>
              {pendingCOs > 0 ? (
                <div className="flex items-center justify-between">
                  <span>Course outcomes</span>
                  <Badge variant="secondary">{pendingCOs}</Badge>
                </div>
              ) : null}
              {pendingJustifications > 0 ? (
                <div className="flex items-center justify-between">
                  <span>Justifications</span>
                  <Badge variant="secondary">{pendingJustifications}</Badge>
                </div>
              ) : null}
              {pendingPlans > 0 ? (
                <div className="flex items-center justify-between">
                  <span>Improvement plans</span>
                  <Badge variant="secondary">{pendingPlans}</Badge>
                </div>
              ) : null}
              {pendingCoAttainment > 0 ? (
                <div className="flex items-center justify-between">
                  <span>CO attainment results</span>
                  <Badge variant="secondary">{pendingCoAttainment}</Badge>
                </div>
              ) : null}
              {pendingPoAttainment + pendingPsoAttainment > 0 ? (
                <div className="flex items-center justify-between">
                  <span>PO/PSO attainment results</span>
                  <Badge variant="secondary">{pendingPoAttainment + pendingPsoAttainment}</Badge>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Department Strength</CardTitle>
          <CardDescription>Active faculty and students per department.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          {departments.length === 0 ? (
            <p className="text-muted-foreground">No departments yet.</p>
          ) : (
            departments.map((d) => (
              <div key={d.id} className="flex items-center justify-between">
                <span>{d.name}</span>
                <span className="text-muted-foreground">
                  {d._count.faculty} faculty · {studentCountByDeptId.get(d.id) ?? 0} students
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Programme-wise PO Attainment</CardTitle>
          <CardDescription>Average final attainment across each programme&apos;s latest calculation run.</CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <p className="text-sm text-muted-foreground">No PO attainment calculated yet.</p>
          ) : (
            <AttainmentBarChart data={chartData} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InstitutionalOverviewSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-72 w-full lg:col-span-2" />
    </div>
  );
}

/** Mirrors each target page's own requirePermission/requireAnyPermission call -- a link only
 * renders if the viewer would actually get past that page's door (PLAN.md's "no dead buttons"). */
function canOpen(permissionCodes: Set<string>, required: PermissionCode | PermissionCode[]): boolean {
  const codes = Array.isArray(required) ? required : [required];
  return codes.some((code) => permissionCodes.has(code));
}

export default async function DashboardPage() {
  const user = await requireUser();
  const permissionCodes = getPermissionCodes(user);
  const roleCodes = getRoleCodes(user);

  const academicLinks = (
    [
      ["Departments", "/academic/departments", PERMISSIONS.DEPARTMENTS_MANAGE],
      ["Academic Years", "/academic/academic-years", PERMISSIONS.ACADEMIC_SESSIONS_MANAGE],
      [
        "Programmes",
        "/academic/programmes",
        [PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE, PERMISSIONS.OBE_PO_MANAGE],
      ],
      [
        "Subjects",
        "/academic/subjects",
        [PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE, PERMISSIONS.OBE_CO_MANAGE, PERMISSIONS.OBE_MAPPING_MANAGE],
      ],
      ["Faculty", "/academic/faculty", PERMISSIONS.FACULTY_MANAGE],
      ["Students", "/academic/students", PERMISSIONS.STUDENTS_MANAGE],
    ] as const satisfies readonly (readonly [string, string, PermissionCode | PermissionCode[]])[]
  ).filter(([, , required]) => canOpen(permissionCodes, required));

  const obeLinks = (
    [
      [
        "Programmes",
        "/academic/programmes",
        [PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE, PERMISSIONS.OBE_PO_MANAGE],
      ],
      [
        "Subjects",
        "/academic/subjects",
        [PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE, PERMISSIONS.OBE_CO_MANAGE, PERMISSIONS.OBE_MAPPING_MANAGE],
      ],
    ] as const satisfies readonly (readonly [string, string, PermissionCode | PermissionCode[]])[]
  ).filter(([, , required]) => canOpen(permissionCodes, required));

  const canSeeAcademicLinks = academicLinks.length > 0;
  const canSeeObeLinks =
    obeLinks.length > 0 &&
    (roleCodes.has(ROLE_CODES.OBE_ADMIN) ||
      permissionCodes.has(PERMISSIONS.OBE_CO_MANAGE) ||
      permissionCodes.has(PERMISSIONS.OBE_PO_MANAGE));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome, {user.fullName.split(" ")[0]}</h1>
        <p className="text-sm text-muted-foreground">
          Here&apos;s what&apos;s configured in the system so far.
        </p>
      </div>

      <Suspense fallback={<KpiSkeleton />}>
        <KpiCards />
      </Suspense>

      {permissionCodes.has(PERMISSIONS.REPORTS_GENERATE) ? (
        <Suspense fallback={<InstitutionalOverviewSkeleton />}>
          <InstitutionalOverview />
        </Suspense>
      ) : null}

      {canSeeAcademicLinks ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Academic Management</CardTitle>
            <CardDescription>
              Departments, academic years, programmes, semesters, subjects, faculty and students.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 text-sm">
            {academicLinks.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-md border px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
              >
                {label}
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {canSeeObeLinks ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">OBE Framework</CardTitle>
            <CardDescription>
              Outcome framework versions, Programme Outcomes and PSOs live on each programme&apos;s
              page; Course Outcomes and CO-PO/CO-PSO mapping live on each subject&apos;s page.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 text-sm">
            {obeLinks.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-md border px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
              >
                {label}
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
