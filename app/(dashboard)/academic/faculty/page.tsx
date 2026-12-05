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
import { CreateFacultyDialog } from "@/components/academic/create-faculty-dialog";
import { CreateLoginDialog } from "@/components/academic/create-login-dialog";
import { ActiveToggle } from "@/components/academic/active-toggle";
import { BackButton } from "@/components/navigation/back-button";
import { toggleFacultyActive, createFacultyLogin } from "./actions";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { ImportCsvDialog } from "@/components/academic/import-csv-dialog";
import { importFaculty } from "./import-actions";

export const metadata = { title: "Faculty | MPI ERP" };

export default async function FacultyPage() {
  await requirePermission(PERMISSIONS.FACULTY_MANAGE);

  const [faculty, departments] = await Promise.all([
    prisma.faculty.findMany({
      include: { department: true, _count: { select: { assignments: true } } },
      orderBy: { fullName: "asc" },
    }),
    prisma.department.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Faculty</h1>
          <p className="text-sm text-muted-foreground">
            Academic records. Create a login to let a faculty member sign in to the Teacher
            Portal.
          </p>
        </div>
        <div className="flex gap-2">
          {faculty.length > 0 ? (
            <DownloadReportLink href="/api/exports/faculty" label="Export CSV" />
          ) : null}
          <ImportCsvDialog
            label="Import CSV"
            templateHref="/api/imports/faculty/template"
            action={importFaculty}
          />
          <CreateFacultyDialog departments={departments.map((d) => ({ id: d.id, name: d.name }))} />
        </div>
      </div>

      {faculty.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No faculty records yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Employee code</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Allocations</TableHead>
              <TableHead>Login</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {faculty.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-medium">{f.fullName}</TableCell>
                <TableCell className="font-mono text-xs">{f.employeeCode}</TableCell>
                <TableCell className="text-muted-foreground">{f.designation ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {f.department?.name ?? "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">{f._count.assignments}</TableCell>
                <TableCell>
                  {f.userId ? (
                    <Badge variant="secondary">Has login</Badge>
                  ) : (
                    <CreateLoginDialog
                      recordId={f.id}
                      defaultEmail={f.email}
                      action={createFacultyLogin}
                    />
                  )}
                </TableCell>
                <TableCell>
                  <ActiveToggle
                    isActive={f.isActive}
                    onToggle={toggleFacultyActive.bind(null, f.id)}
                    label={`Active status for ${f.fullName}`}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
