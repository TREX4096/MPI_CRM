import Link from "next/link";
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
import { CreateClassSectionDialog } from "@/components/academic/create-class-section-dialog";
import { ManageTimetableDialog } from "@/components/academic/manage-timetable-dialog";
import { BackButton } from "@/components/navigation/back-button";
import { DownloadReportLink } from "@/components/academic/download-report-link";

export const metadata = { title: "Semester | MPI ERP" };

export default async function SemesterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);
  const { id } = await params;

  const semester = await prisma.semester.findUnique({
    where: { id },
    include: {
      programme: true,
      session: true,
      classSections: {
        include: {
          _count: { select: { enrollments: true } },
          timetableEntries: { include: { subject: { select: { code: true } } } },
        },
      },
      subjects: true,
    },
  });
  if (!semester) notFound();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton fallbackHref={`/academic/programmes/${semester.programmeId}`} />
          <h1 className="mt-1 text-2xl font-semibold">
            {semester.name ?? `Semester ${semester.number}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            <Link href={`/academic/programmes/${semester.programmeId}`} className="hover:underline">
              {semester.programme.name}
            </Link>{" "}
            · {semester.session.name}
          </p>
        </div>
        <DownloadReportLink href={`/api/reports/semester-obe/${semester.id}`} label="Semester OBE Report" />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Class sections</h2>
        <CreateClassSectionDialog semesterId={semester.id} />
      </div>

      {semester.classSections.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No sections yet.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Section</TableHead>
              <TableHead>Enrolled students</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {semester.classSections.map((section) => (
              <TableRow key={section.id}>
                <TableCell className="font-medium">{section.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {section._count.enrollments}
                </TableCell>
                <TableCell>
                  <ManageTimetableDialog
                    semesterId={semester.id}
                    sectionId={section.id}
                    sectionName={section.name}
                    subjects={semester.subjects.map((s) => ({ id: s.id, code: s.code, name: s.name }))}
                    entries={section.timetableEntries.map((e) => ({
                      id: e.id,
                      dayOfWeek: e.dayOfWeek,
                      startTime: e.startTime,
                      endTime: e.endTime,
                      subjectCode: e.subject.code,
                    }))}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div>
        <h2 className="text-lg font-semibold">Subjects in this semester</h2>
        {semester.subjects.length === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No subjects assigned to this semester yet. Add or edit a subject from the{" "}
            <Link href="/academic/subjects" className="underline">
              Subjects
            </Link>{" "}
            page and select this semester.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1">
            {semester.subjects.map((subject) => (
              <li key={subject.id} className="text-sm">
                <Link href="/academic/subjects" className="hover:underline">
                  {subject.code} — {subject.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
