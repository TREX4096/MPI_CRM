import Link from "next/link";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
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
import { CreateProgrammeDialog } from "@/components/academic/create-programme-dialog";
import { ActiveToggle } from "@/components/academic/active-toggle";
import { BackButton } from "@/components/navigation/back-button";
import { toggleProgrammeActive } from "./actions";

export const metadata = { title: "Programmes | MPI ERP" };

export default async function ProgrammesPage() {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE,
    PERMISSIONS.OBE_PO_MANAGE,
  ]);
  const canManageProgrammes = hasPermission(user, PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE);

  const [programmes, departments] = await Promise.all([
    prisma.programme.findMany({
      include: { department: true, _count: { select: { subjects: true, semesters: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.department.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Programmes</h1>
          <p className="text-sm text-muted-foreground">
            BBA, BCA and PGDM per MPI&apos;s published course list — add more as approved.
          </p>
        </div>
        {canManageProgrammes ? (
          <CreateProgrammeDialog departments={departments.map((d) => ({ id: d.id, name: d.name }))} />
        ) : null}
      </div>

      {programmes.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No programmes yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Semesters</TableHead>
              <TableHead>Subjects</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {programmes.map((programme) => (
              <TableRow key={programme.id}>
                <TableCell className="font-mono text-xs">
                  <Link href={`/academic/programmes/${programme.id}`} className="hover:underline">
                    {programme.code}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">{programme.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{programme.programmeType}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {programme.durationYears ? `${programme.durationYears} yr` : "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {programme._count.semesters}
                  {programme.semesterCount ? ` / ${programme.semesterCount}` : ""}
                </TableCell>
                <TableCell className="text-muted-foreground">{programme._count.subjects}</TableCell>
                <TableCell>
                  {canManageProgrammes ? (
                    <ActiveToggle
                      isActive={programme.isActive}
                      onToggle={toggleProgrammeActive.bind(null, programme.id)}
                      label={`Active status for ${programme.name}`}
                    />
                  ) : (
                    <Badge variant={programme.isActive ? "default" : "outline"}>
                      {programme.isActive ? "Active" : "Inactive"}
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
