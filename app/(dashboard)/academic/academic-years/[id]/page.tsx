import { notFound } from "next/navigation";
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
import { CreateAcademicSessionDialog } from "@/components/academic/create-academic-session-dialog";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Academic Year | MPI ERP" };

export default async function AcademicYearDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.ACADEMIC_SESSIONS_MANAGE);
  const { id } = await params;

  const year = await prisma.academicYear.findUnique({
    where: { id },
    include: { sessions: { orderBy: { startDate: "asc" } } },
  });

  if (!year) notFound();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton fallbackHref="/academic/academic-years" />
          <h1 className="mt-1 text-2xl font-semibold">{year.label}</h1>
          <p className="text-sm text-muted-foreground">
            {year.startDate.toLocaleDateString()} – {year.endDate.toLocaleDateString()}
          </p>
        </div>
        <CreateAcademicSessionDialog academicYearId={year.id} />
      </div>

      {year.sessions.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No sessions yet in this academic year.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Admission year</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {year.sessions.map((session) => (
              <TableRow key={session.id}>
                <TableCell className="font-medium">{session.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {session.startDate.toLocaleDateString()} –{" "}
                  {session.endDate.toLocaleDateString()}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {session.admissionYear ?? "—"}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{session.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
