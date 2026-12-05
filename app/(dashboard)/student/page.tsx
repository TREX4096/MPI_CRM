import Link from "next/link";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { DAY_LABELS } from "@/lib/validations/timetable";

export const metadata = { title: "My Academics | MPI ERP" };

export default async function StudentPortalPage() {
  const user = await requireUser();

  const student = await prisma.student.findUnique({
    where: { userId: user.id },
    include: {
      programme: true,
      enrollments: {
        include: {
          subjectOffering: {
            include: { subject: true, session: true },
          },
        },
        orderBy: { subjectOffering: { session: { startDate: "desc" } } },
      },
    },
  });

  if (!student) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">My Academics</h1>
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No student record is linked to your account yet. Ask an administrator to create one
          for you on the Students page.
        </p>
      </div>
    );
  }

  const offeringIds = student.enrollments.map((e) => e.subjectOfferingId);
  const sectionIds = [...new Set(student.enrollments.map((e) => e.sectionId).filter((id): id is string => Boolean(id)))];

  const [attendanceRecords, releasedAssessmentsCount, timetableEntries] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: {
        studentId: student.id,
        attendanceSession: { subjectOfferingId: { in: offeringIds } },
      },
      include: { status: true },
    }),
    prisma.studentAssessment.count({
      where: { studentId: student.id, assessment: { status: "APPROVED" } },
    }),
    prisma.timetableEntry.findMany({
      where: { sectionId: { in: sectionIds } },
      include: { subject: { select: { code: true, name: true } } },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    }),
  ]);

  const attendancePercent =
    attendanceRecords.length === 0
      ? null
      : Math.round(
          (attendanceRecords.filter((r) => r.status.countsAsPresent).length /
            attendanceRecords.length) *
            100,
        );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">My Academics</h1>
          <p className="text-sm text-muted-foreground">
            {student.fullName} · {student.programme.name} · {student.admissionNumber}
          </p>
        </div>
        <DownloadReportLink
          href={`/api/reports/student-progress/${student.id}`}
          label="Download progress report"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Enrolled subjects</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">{student.enrollments.length}</CardTitle>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overall attendance</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              {attendancePercent === null ? "—" : `${attendancePercent}%`}
            </CardTitle>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Released results</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">{releasedAssessmentsCount}</CardTitle>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">My subjects</h2>
        {student.enrollments.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Not enrolled in any subject yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {student.enrollments.map((enrollment) => {
              const offering = enrollment.subjectOffering;
              return (
                <li key={enrollment.id}>
                  <Link
                    href={`/student/offerings/${offering.id}`}
                    className="flex items-center justify-between gap-4 rounded-md border p-3 hover:bg-accent hover:text-accent-foreground"
                  >
                    <div>
                      <p className="text-sm font-medium">{offering.subject.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {offering.subject.code} · {offering.session.name}
                      </p>
                    </div>
                    <Badge variant="outline">View</Badge>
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
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
