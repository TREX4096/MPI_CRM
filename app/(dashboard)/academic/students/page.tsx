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
import { CreateStudentDialog } from "@/components/academic/create-student-dialog";
import { CreateLoginDialog } from "@/components/academic/create-login-dialog";
import { ActiveToggle } from "@/components/academic/active-toggle";
import { BackButton } from "@/components/navigation/back-button";
import { toggleStudentActive, createStudentLogin } from "./actions";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { ImportCsvDialog } from "@/components/academic/import-csv-dialog";
import { importStudents } from "./import-actions";

export const metadata = { title: "Students | MPI ERP" };

export default async function StudentsPage() {
  await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const [students, programmes] = await Promise.all([
    prisma.student.findMany({
      include: { programme: true, _count: { select: { enrollments: true } } },
      orderBy: { fullName: "asc" },
    }),
    prisma.programme.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Students</h1>
          <p className="text-sm text-muted-foreground">
            Academic records. Create a login to let a student sign in to the Student Portal.
          </p>
        </div>
        <div className="flex gap-2">
          {students.length > 0 ? (
            <DownloadReportLink href="/api/exports/students" label="Export CSV" />
          ) : null}
          <ImportCsvDialog
            label="Import CSV"
            templateHref="/api/imports/students/template"
            action={importStudents}
          />
          <CreateStudentDialog programmes={programmes.map((p) => ({ id: p.id, name: p.name }))} />
        </div>
      </div>

      {students.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No students yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Admission no.</TableHead>
              <TableHead>Programme</TableHead>
              <TableHead>Admission year</TableHead>
              <TableHead>Enrollments</TableHead>
              <TableHead>Login</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.fullName}</TableCell>
                <TableCell className="font-mono text-xs">{s.admissionNumber}</TableCell>
                <TableCell className="text-muted-foreground">{s.programme.name}</TableCell>
                <TableCell className="text-muted-foreground">{s.admissionYear ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">{s._count.enrollments}</TableCell>
                <TableCell>
                  {s.userId ? (
                    <Badge variant="secondary">Has login</Badge>
                  ) : (
                    <CreateLoginDialog
                      recordId={s.id}
                      defaultEmail={s.email}
                      action={createStudentLogin}
                    />
                  )}
                </TableCell>
                <TableCell>
                  <ActiveToggle
                    isActive={s.isActive}
                    onToggle={toggleStudentActive.bind(null, s.id)}
                    label={`Active status for ${s.fullName}`}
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
