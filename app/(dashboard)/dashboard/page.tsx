import { Suspense } from "react";
import { requireUser, getPermissionCodes, getRoleCodes } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS, ROLE_CODES } from "@/lib/permissions/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Info } from "lucide-react";

export const metadata = { title: "Dashboard | MPI ERP" };

async function KpiCards() {
  const [adminCount, roleCount, departmentCount, institution] = await Promise.all([
    prisma.userProfile.count(),
    prisma.role.count(),
    prisma.department.count(),
    prisma.institution.findFirst(),
  ]);

  const cards = [
    { label: "Platform users", value: adminCount },
    { label: "Roles configured", value: roleCount },
    { label: "Departments", value: departmentCount },
    { label: "Institution profile", value: institution ? "Configured" : "Not set up" },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const permissionCodes = getPermissionCodes(user);
  const roleCodes = getRoleCodes(user);

  const canSeeAcademicNote =
    roleCodes.has(ROLE_CODES.ACADEMIC_ADMIN) || permissionCodes.has(PERMISSIONS.ACADEMIC_SESSIONS_MANAGE);
  const canSeeObeNote = roleCodes.has(ROLE_CODES.OBE_ADMIN) || permissionCodes.has(PERMISSIONS.OBE_CO_MANAGE);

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

      {canSeeAcademicNote ? (
        <Alert>
          <Info />
          <AlertTitle>Academic management is scheduled for Phase 2</AlertTitle>
          <AlertDescription>
            Academic years, sessions, programmes, semesters and subject management will appear
            here once Phase 2 is built. Phase 1 covers authentication, roles and the dashboard
            shell.
          </AlertDescription>
        </Alert>
      ) : null}

      {canSeeObeNote ? (
        <Alert>
          <Info />
          <AlertTitle>OBE tools are scheduled for Phase 3</AlertTitle>
          <AlertDescription>
            Course Outcomes, Programme Outcomes, Bloom&apos;s Taxonomy and CO-PO mapping will
            appear here once Phase 3 is built.
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
