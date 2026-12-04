import Image from "next/image";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InstitutionForm } from "@/components/academic/institution-form";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Institution Profile | MPI ERP" };

export default async function InstitutionProfilePage() {
  await requirePermission(PERMISSIONS.INSTITUTION_MANAGE);
  const institution = await prisma.institution.findFirst();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton />
        <h1 className="mt-1 text-2xl font-semibold">Institution Profile</h1>
        <p className="text-sm text-muted-foreground">
          This information appears on the login screen, dashboard header and every generated
          PDF report (PLAN.md section 4.2).
        </p>
      </div>

      <Card className="max-w-3xl">
        <CardHeader className="flex-row items-center gap-4">
          <Image
            src="/branding/mpi-logo.webp"
            alt="MPI"
            width={48}
            height={48}
            className="rounded"
          />
          <div>
            <CardTitle>{institution?.shortName ?? "Not configured yet"}</CardTitle>
            <CardDescription>
              {institution
                ? "Edit the details below and save to update every page that displays them."
                : "No institution profile exists yet. Fill in the form below to create one."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <InstitutionForm institution={institution} />
        </CardContent>
      </Card>
    </div>
  );
}
