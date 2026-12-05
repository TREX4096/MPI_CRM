import Link from "next/link";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DAY_LABELS } from "@/lib/validations/timetable";

export const metadata = { title: "My Teaching | MPI ERP" };

export default async function TeacherPortalPage() {
  const user = await requireUser();

  const faculty = await prisma.faculty.findUnique({
    where: { userId: user.id },
    include: {
      assignments: {
        include: {
          subjectOffering: {
            include: {
              subject: { include: { programme: true } },
              session: true,
              section: true,
              _count: { select: { studentEnrollments: true, assessments: true } },
            },
          },
        },
        orderBy: { subjectOffering: { session: { startDate: "desc" } } },
      },
    },
  });

  if (!faculty) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">My Teaching</h1>
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No faculty record is linked to your account yet. Ask an administrator to create one
          for you on the Faculty page.
        </p>
      </div>
    );
  }

  const totalStudents = faculty.assignments.reduce(
    (sum, a) => sum + a.subjectOffering._count.studentEnrollments,
    0,
  );

  const sectionSubjectPairs = faculty.assignments
    .filter((a) => a.subjectOffering.section)
    .map((a) => ({ sectionId: a.subjectOffering.section!.id, subjectId: a.subjectOffering.subjectId }));

  const timetableEntries =
    sectionSubjectPairs.length === 0
      ? []
      : await prisma.timetableEntry.findMany({
          where: { OR: sectionSubjectPairs },
          include: { subject: { select: { code: true, name: true } }, section: { select: { name: true } } },
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
        });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">My Teaching</h1>
        <p className="text-sm text-muted-foreground">
          {faculty.fullName} · {faculty.designation ?? "Faculty"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Assigned offerings</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">{faculty.assignments.length}</CardTitle>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total students</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">{totalStudents}</CardTitle>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">Assigned subjects</h2>
        {faculty.assignments.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No subjects assigned yet. Ask an administrator to assign you to an offering.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {faculty.assignments.map((assignment) => {
              const offering = assignment.subjectOffering;
              return (
                <li key={assignment.id}>
                  <Link
                    href={`/academic/offerings/${offering.id}`}
                    className="flex items-center justify-between gap-4 rounded-md border p-3 hover:bg-accent hover:text-accent-foreground"
                  >
                    <div>
                      <p className="text-sm font-medium">{offering.subject.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {offering.subject.code} · {offering.subject.programme.name} ·{" "}
                        {offering.session.name}
                        {offering.section ? ` · Section ${offering.section.name}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">
                        {offering._count.studentEnrollments} student
                        {offering._count.studentEnrollments === 1 ? "" : "s"}
                      </Badge>
                      <Badge variant="outline">
                        {offering._count.assessments} assessment
                        {offering._count.assessments === 1 ? "" : "s"}
                      </Badge>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">My Timetable</h2>
        {timetableEntries.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No timetable entries yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {timetableEntries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-4 rounded-md border p-3 text-sm"
              >
                <span className="font-medium">{DAY_LABELS[entry.dayOfWeek]}</span>
                <span className="text-muted-foreground">
                  {entry.startTime}–{entry.endTime}
                </span>
                <span>
                  {entry.subject.code} — {entry.subject.name}
                </span>
                <Badge variant="outline">Section {entry.section.name}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
