import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { assertStudentEnrolledInOffering } from "@/lib/academic/student-scope";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "My Subject | MPI ERP" };

export default async function StudentOfferingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  let student;
  try {
    student = await assertStudentEnrolledInOffering(user, id);
  } catch {
    notFound();
  }

  const offering = await prisma.subjectOffering.findUniqueOrThrow({
    where: { id },
    include: { subject: true, session: true },
  });

  const [attendanceSessions, releasedAssessments] = await Promise.all([
    prisma.attendanceSession.findMany({
      where: { subjectOfferingId: id },
      include: {
        records: { where: { studentId: student.id }, include: { status: true } },
      },
      orderBy: { sessionDate: "desc" },
    }),
    prisma.assessment.findMany({
      where: { subjectOfferingId: id, status: "APPROVED" },
      include: {
        category: true,
        studentAssessments: {
          where: { studentId: student.id },
          include: { questionMarks: { include: { question: true } } },
        },
      },
      orderBy: { assessmentDate: "desc" },
    }),
  ]);

  const presentCount = attendanceSessions.filter(
    (s) => s.records[0]?.status.countsAsPresent,
  ).length;
  const markedCount = attendanceSessions.filter((s) => s.records.length > 0).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <BackButton fallbackHref="/student" />
        <h1 className="mt-1 text-2xl font-semibold">{offering.subject.name}</h1>
        <p className="text-sm text-muted-foreground">
          {offering.subject.code} · {offering.session.name}
        </p>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">
          Attendance {markedCount > 0 ? `(${Math.round((presentCount / markedCount) * 100)}%)` : ""}
        </h2>
        {attendanceSessions.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No attendance recorded yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendanceSessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell>{session.sessionDate.toLocaleDateString()}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {session.periodLabel ?? "—"}
                  </TableCell>
                  <TableCell>
                    {session.records[0] ? (
                      <Badge variant={session.records[0].status.countsAsPresent ? "default" : "outline"}>
                        {session.records[0].status.name}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not marked</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">Released results</h2>
        {releasedAssessments.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No results released yet.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {releasedAssessments.map((assessment) => {
              const sa = assessment.studentAssessments[0];
              return (
                <Card key={assessment.id}>
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">
                      {assessment.name}{" "}
                      <span className="font-normal text-muted-foreground">
                        ({assessment.category.name})
                      </span>
                    </CardTitle>
                    <Badge variant="secondary">
                      {sa?.totalMarks?.toString() ?? "—"} / {assessment.maxMarks.toString()}
                    </Badge>
                  </CardHeader>
                  {sa && sa.questionMarks.length > 0 ? (
                    <CardContent>
                      <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                        {sa.questionMarks.map((qm) => (
                          <li key={qm.id} className="flex justify-between">
                            <span>{qm.question.code}</span>
                            <span>
                              {qm.marksObtained.toString()} / {qm.question.maxMarks.toString()}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  ) : (
                    <CardContent className="text-sm text-muted-foreground">
                      {sa ? sa.status : "Not assessed"}
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
