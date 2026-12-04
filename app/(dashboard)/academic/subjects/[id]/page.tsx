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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateOfferingDialog } from "@/components/academic/create-offering-dialog";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Subject | MPI ERP" };

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);
  const { id } = await params;

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      programme: true,
      semester: { include: { classSections: true } },
      subjectType: true,
      offerings: {
        include: {
          session: true,
          section: true,
          _count: { select: { facultyAssignments: true, studentEnrollments: true } },
        },
        orderBy: { session: { startDate: "desc" } },
      },
    },
  });
  if (!subject) notFound();

  const sessions = await prisma.academicSession.findMany({ orderBy: { startDate: "desc" } });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton fallbackHref="/academic/subjects" />
        <h1 className="mt-1 text-2xl font-semibold">{subject.name}</h1>
        <p className="text-sm text-muted-foreground">
          {subject.code} ·{" "}
          <Link href={`/academic/programmes/${subject.programmeId}`} className="hover:underline">
            {subject.programme.name}
          </Link>
          {subject.semester ? ` · ${subject.semester.name ?? `Semester ${subject.semester.number}`}` : ""}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Type</p>
            <p className="font-medium">{subject.subjectType?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Credits</p>
            <p className="font-medium">{subject.credits?.toString() ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Lecture / Tutorial / Practical</p>
            <p className="font-medium">
              {subject.lectureHours ?? 0} / {subject.tutorialHours ?? 0} /{" "}
              {subject.practicalHours ?? 0}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Offerings</h2>
        <CreateOfferingDialog
          subjectId={subject.id}
          sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
          sections={(subject.semester?.classSections ?? []).map((s) => ({
            id: s.id,
            name: s.name,
          }))}
        />
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        An offering is this subject actually run in one session (and optionally one section) —
        faculty are assigned and students are enrolled against a specific offering.
      </p>

      {subject.offerings.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          No offerings yet. Add one for the session this subject is being taught in.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Session</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Faculty</TableHead>
              <TableHead>Students enrolled</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subject.offerings.map((offering) => (
              <TableRow key={offering.id}>
                <TableCell className="font-medium">
                  <Link href={`/academic/offerings/${offering.id}`} className="hover:underline">
                    {offering.session.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {offering.section?.name ?? "All"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {offering._count.facultyAssignments}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {offering._count.studentEnrollments}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
