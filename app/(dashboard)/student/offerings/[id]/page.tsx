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
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { SubmitAssignmentDialog } from "@/components/academic/submit-assignment-dialog";
import { AskQueryDialog } from "@/components/academic/ask-query-dialog";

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

  const [attendanceSessions, releasedAssessments, studyMaterials, assignments] = await Promise.all([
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
    prisma.studyMaterial.findMany({
      where: { subjectId: offering.subjectId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.assignment.findMany({
      where: { assessment: { subjectOfferingId: id } },
      include: {
        submissions: { where: { studentId: student.id } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const queries = await prisma.studentQuery.findMany({
    where: { studentId: student.id, subjectOfferingId: id },
    orderBy: { createdAt: "desc" },
  });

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

      <div>
        <h2 className="mb-2 text-lg font-semibold">Study Materials</h2>
        {studyMaterials.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No study materials yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {studyMaterials.map((material) => (
              <li
                key={material.id}
                className="flex items-center justify-between gap-4 rounded-md border p-3"
              >
                <p className="text-sm font-medium">{material.title}</p>
                <DownloadReportLink
                  href={`/api/files/study-material/${material.id}`}
                  label="Download"
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold">Assignments</h2>
        {assignments.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No assignments yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {assignments.map((assignment) => {
              const submission = assignment.submissions[0];
              const graded = submission?.marksObtained !== null && submission?.marksObtained !== undefined;
              const late = Boolean(
                submission && assignment.dueDate && submission.submittedAt > assignment.dueDate,
              );
              return (
                <li
                  key={assignment.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-md border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{assignment.title}</p>
                    {assignment.dueDate ? (
                      <p className="text-xs text-muted-foreground">
                        Due {assignment.dueDate.toLocaleDateString()}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {graded ? (
                      <Badge variant="default">{submission.marksObtained!.toString()} marks</Badge>
                    ) : submission ? (
                      <Badge variant="secondary">Submitted</Badge>
                    ) : (
                      <Badge variant="outline">Not submitted</Badge>
                    )}
                    {late ? <Badge variant="destructive">Late</Badge> : null}
                    {!graded ? (
                      <SubmitAssignmentDialog
                        offeringId={id}
                        assignmentId={assignment.id}
                        label={submission ? "Resubmit" : "Submit"}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Questions</h2>
          <AskQueryDialog offeringId={id} />
        </div>
        {queries.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No questions asked yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {queries.map((query) => (
              <li key={query.id} className="rounded-md border p-3">
                <p className="text-sm font-medium">{query.message}</p>
                {query.response ? (
                  <p className="mt-1 text-sm text-muted-foreground">Answer: {query.response}</p>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">Awaiting a response.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
