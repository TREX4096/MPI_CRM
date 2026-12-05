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
import { CreateSubjectDialog } from "@/components/academic/create-subject-dialog";
import { CreateSubjectTypeDialog } from "@/components/academic/create-subject-type-dialog";
import { ActiveToggle } from "@/components/academic/active-toggle";
import { BackButton } from "@/components/navigation/back-button";
import { toggleSubjectActive } from "./actions";
import { getAssignedSubjectIds } from "@/lib/academic/faculty-scope";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { ImportCsvDialog } from "@/components/academic/import-csv-dialog";
import { importSubjects } from "./import-actions";
import { importCourseOutcomes } from "./import-co-actions";

export const metadata = { title: "Subjects | MPI ERP" };

export default async function SubjectsPage() {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.OBE_MAPPING_MANAGE,
  ]);
  const canManageSubjects = hasPermission(user, PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);
  const canManageCOs = hasPermission(user, PERMISSIONS.OBE_CO_MANAGE);
  const assignedSubjectIds = await getAssignedSubjectIds(user);

  const [subjects, programmes, semesters, departments, subjectTypes] = await Promise.all([
    prisma.subject.findMany({
      where: assignedSubjectIds === null ? undefined : { id: { in: assignedSubjectIds } },
      include: {
        programme: true,
        semester: true,
        subjectType: true,
        _count: { select: { offerings: true } },
      },
      orderBy: [{ programme: { name: "asc" } }, { code: "asc" }],
    }),
    prisma.programme.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.semester.findMany({ include: { programme: true }, orderBy: { number: "asc" } }),
    prisma.department.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.subjectType.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton />
          <h1 className="mt-1 text-2xl font-semibold">Subjects</h1>
          <p className="text-sm text-muted-foreground">
            Demo/sample subjects are not seeded here — add only MPI&apos;s approved subjects
            (PLAN.md section 8.5).
          </p>
        </div>
        {canManageSubjects || canManageCOs ? (
          <div className="flex flex-wrap gap-2">
            {canManageCOs ? (
              <ImportCsvDialog
                label="Import Course Outcomes"
                templateHref="/api/imports/course-outcomes/template"
                action={importCourseOutcomes}
              />
            ) : null}
            {canManageSubjects && subjects.length > 0 ? (
              <DownloadReportLink href="/api/exports/subjects" label="Export CSV" />
            ) : null}
            {canManageSubjects ? (
              <ImportCsvDialog
                label="Import CSV"
                templateHref="/api/imports/subjects/template"
                action={importSubjects}
              />
            ) : null}
            {canManageSubjects ? <CreateSubjectTypeDialog /> : null}
            {canManageSubjects ? (
              <CreateSubjectDialog
                programmes={programmes.map((p) => ({ id: p.id, name: p.name }))}
                semesters={semesters.map((s) => ({
                  id: s.id,
                  programmeId: s.programmeId,
                  label: `${s.programme.name} — ${s.name ?? `Semester ${s.number}`}`,
                }))}
                departments={departments.map((d) => ({ id: d.id, name: d.name }))}
                subjectTypes={subjectTypes.map((t) => ({ id: t.id, name: t.name }))}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {subjects.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No subjects yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Programme</TableHead>
              <TableHead>Semester</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Credits</TableHead>
              <TableHead>Offerings</TableHead>
              <TableHead>Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subjects.map((subject) => (
              <TableRow key={subject.id}>
                <TableCell className="font-mono text-xs">
                  <Link href={`/academic/subjects/${subject.id}`} className="hover:underline">
                    {subject.code}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">{subject.name}</TableCell>
                <TableCell className="text-muted-foreground">{subject.programme.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {subject.semester
                    ? subject.semester.name ?? `Semester ${subject.semester.number}`
                    : "—"}
                </TableCell>
                <TableCell>
                  {subject.subjectType ? (
                    <Badge variant="secondary">{subject.subjectType.name}</Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {subject.credits?.toString() ?? "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {subject._count.offerings}
                </TableCell>
                <TableCell>
                  {canManageSubjects ? (
                    <ActiveToggle
                      isActive={subject.isActive}
                      onToggle={toggleSubjectActive.bind(null, subject.id)}
                      label={`Active status for ${subject.name}`}
                    />
                  ) : (
                    <Badge variant={subject.isActive ? "default" : "outline"}>
                      {subject.isActive ? "Active" : "Inactive"}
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
