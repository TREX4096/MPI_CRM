import { Suspense } from "react";
import Link from "next/link";
import { requireUser, getPermissionCodes, getRoleCodes } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS, ROLE_CODES } from "@/lib/permissions/constants";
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

export default async function DashboardPage() {
  const user = await requireUser();
  const permissionCodes = getPermissionCodes(user);
  const roleCodes = getRoleCodes(user);

  const canSeeAcademicLinks =
    roleCodes.has(ROLE_CODES.ACADEMIC_ADMIN) ||
    permissionCodes.has(PERMISSIONS.ACADEMIC_SESSIONS_MANAGE);
  const canSeeObeLinks =
    roleCodes.has(ROLE_CODES.OBE_ADMIN) ||
    permissionCodes.has(PERMISSIONS.OBE_CO_MANAGE) ||
    permissionCodes.has(PERMISSIONS.OBE_PO_MANAGE);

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
            {[
              ["Departments", "/academic/departments"],
              ["Academic Years", "/academic/academic-years"],
              ["Programmes", "/academic/programmes"],
              ["Subjects", "/academic/subjects"],
              ["Faculty", "/academic/faculty"],
              ["Students", "/academic/students"],
            ].map(([label, href]) => (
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
            <Link
              href="/academic/programmes"
              className="rounded-md border px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
            >
              Programmes
            </Link>
            <Link
              href="/academic/subjects"
              className="rounded-md border px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
            >
              Subjects
            </Link>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
