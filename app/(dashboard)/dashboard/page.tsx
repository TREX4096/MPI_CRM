import { Suspense } from "react";
import Link from "next/link";
import { requireUser, getPermissionCodes, getRoleCodes } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS, ROLE_CODES, type PermissionCode } from "@/lib/permissions/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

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
