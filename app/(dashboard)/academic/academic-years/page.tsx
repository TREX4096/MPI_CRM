import Link from "next/link";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreateAcademicYearDialog } from "@/components/academic/create-academic-year-dialog";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Academic Years | MPI ERP" };

export default async function AcademicYearsPage() {
  await requirePermission(PERMISSIONS.ACADEMIC_SESSIONS_MANAGE);

  const years = await prisma.academicYear.findMany({
    include: { _count: { select: { sessions: true } } },
    orderBy: { startDate: "desc" },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Academic Years</h1>
          <p className="text-sm text-muted-foreground">
            Each year contains sessions/terms configured on its own page.
          </p>
        </div>
        <CreateAcademicYearDialog />
      </div>

      {years.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No academic years yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Sessions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {years.map((year) => (
              <TableRow key={year.id}>
                <TableCell className="font-medium">
                  <Link href={`/academic/academic-years/${year.id}`} className="hover:underline">
                    {year.label}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {year.startDate.toLocaleDateString()} – {year.endDate.toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{year.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{year._count.sessions}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
