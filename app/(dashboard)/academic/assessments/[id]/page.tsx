import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateQuestionDialog } from "@/components/academic/create-question-dialog";
import { MapQuestionOutcomeDialog } from "@/components/academic/map-question-outcome-dialog";
import { MarksEntryGrid } from "@/components/academic/marks-entry-grid";
import { PublishAssessmentButton } from "@/components/academic/publish-assessment-button";
import { BackButton } from "@/components/navigation/back-button";
import { publishAssessment, saveAssessmentMarks } from "./actions";
import type { AssessmentParticipationStatus } from "@/lib/generated/prisma/enums";
import { assertCanActOnAssessment } from "@/lib/academic/faculty-scope";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { CreateAssignmentDialog } from "@/components/academic/create-assignment-dialog";
import { GradeSubmissionForm } from "@/components/academic/grade-submission-form";
import { gradeAssignmentSubmission } from "./assignment-actions";

export const metadata = { title: "Assessment | MPI ERP" };

export default async function AssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAnyPermission([
    PERMISSIONS.ASSESSMENT_CREATE,
    PERMISSIONS.MARKS_ENTER,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.MARKS_PUBLISH,
  ]);
  const canManageAssessment = hasPermission(user, PERMISSIONS.ASSESSMENT_CREATE);
  const canMapOutcomes = hasPermission(user, PERMISSIONS.OBE_CO_MANAGE);
  const canEnterMarks = hasPermission(user, PERMISSIONS.MARKS_ENTER);
  const canPublish = hasPermission(user, PERMISSIONS.MARKS_PUBLISH);

  const { id } = await params;

  // See lib/academic/faculty-scope.ts -- Faculty can only open assessments
  // on offerings they're actually assigned to.
  try {
    await assertCanActOnAssessment(user, id);
  } catch {
    notFound();
  }

  const assessment = await prisma.assessment.findUnique({
    where: { id },
    include: {
      category: true,
      subjectOffering: {
        include: {
          subject: true,
          session: true,
          studentEnrollments: { include: { student: true } },
        },
      },
      questions: {
        include: { outcomeMappings: { include: { courseOutcome: true } } },
        orderBy: { code: "asc" },
      },
      studentAssessments: { include: { questionMarks: true } },
      assignments: {
        include: {
          submissions: { include: { student: true, file: true }, orderBy: { submittedAt: "desc" } },
        },
      },
    },
  });
  if (!assessment) notFound();

  const courseOutcomes = await prisma.courseOutcome.findMany({
    where: { subjectId: assessment.subjectOffering.subjectId },
    orderBy: { code: "asc" },
  });

  const students = assessment.subjectOffering.studentEnrollments.map((e) => ({
    id: e.student.id,
    fullName: e.student.fullName,
    admissionNumber: e.student.admissionNumber,
  }));

  const existing: Record<
    string,
    { status: AssessmentParticipationStatus; marks: Record<string, string> }
  > = {};
  for (const sa of assessment.studentAssessments) {
    existing[sa.studentId] = {
      status: sa.status,
      marks: Object.fromEntries(
        sa.questionMarks.map((qm) => [qm.questionId, qm.marksObtained.toString()]),
      ),
    };
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton
            fallbackHref={`/academic/offerings/${assessment.subjectOfferingId}`}
          />
          <h1 className="mt-1 text-2xl font-semibold">{assessment.name}</h1>
          <p className="text-sm text-muted-foreground">
            <Link
              href={`/academic/offerings/${assessment.subjectOfferingId}`}
              className="hover:underline"
            >
              {assessment.subjectOffering.subject.name}
            </Link>{" "}
            · {assessment.category.name} · Max {assessment.maxMarks.toString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{assessment.status}</Badge>
          {canPublish && assessment.status !== "APPROVED" ? (
            <PublishAssessmentButton onPublish={publishAssessment.bind(null, assessment.id)} />
          ) : null}
        </div>
      </div>

      <Tabs defaultValue="questions">
        <TabsList>
          <TabsTrigger value="questions">Questions</TabsTrigger>
          <TabsTrigger value="marks">Marks Entry</TabsTrigger>
          <TabsTrigger value="assignment">Assignment</TabsTrigger>
        </TabsList>

        <TabsContent value="questions" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Question bank</h2>
            {canManageAssessment ? <CreateQuestionDialog assessmentId={assessment.id} /> : null}
          </div>

          {assessment.questions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No questions yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {assessment.questions.map((q) => (
                <li key={q.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">
                        {q.code}{" "}
                        <span className="font-normal text-muted-foreground">
                          /{q.maxMarks.toString()}
                        </span>
                        {q.bloomLevel ? (
                          <Badge variant="outline" className="ml-2">
                            {q.bloomLevel}
                          </Badge>
                        ) : null}
                      </p>
                      <p className="text-sm text-muted-foreground">{q.text}</p>
                      {q.outcomeMappings.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {q.outcomeMappings.map((m) => (
                            <Badge key={m.id} variant="secondary">
                              {m.courseOutcome.code}: {m.allocatedMarks.toString()}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    {canMapOutcomes ? (
                      <MapQuestionOutcomeDialog
                        assessmentId={assessment.id}
                        questionId={q.id}
                        courseOutcomes={courseOutcomes.map((co) => ({ id: co.id, code: co.code }))}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="marks" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Marks entry</h2>
            {assessment.studentAssessments.length > 0 ? (
              <DownloadReportLink
                href={`/api/reports/assessment-marks/${assessment.id}`}
                label="Marks Report"
              />
            ) : null}
          </div>
          {students.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No students enrolled in this offering yet.
            </p>
          ) : canEnterMarks ? (
            <MarksEntryGrid
              students={students}
              questions={assessment.questions.map((q) => ({
                id: q.id,
                code: q.code,
                maxMarks: q.maxMarks.toString(),
              }))}
              existing={existing}
              isPublished={assessment.status === "APPROVED"}
              onSave={async (rows, correctionReason) => {
                "use server";
                await saveAssessmentMarks(assessment.id, rows, correctionReason);
              }}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  {assessment.studentAssessments.length} of {students.length} students assessed.
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                You do not have permission to enter marks for this assessment.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="assignment" className="flex flex-col gap-4">
          <p className="-mb-2 text-xs text-muted-foreground">
            The marks recorded here are a simple per-student total for tracking submissions. For
            this assignment&apos;s marks to count toward CO attainment, map its questions to COs
            (Questions tab) and enter marks there (Marks Entry tab) instead.
          </p>
          {assessment.assignments.length === 0 ? (
            <div className="flex items-center justify-between rounded-lg border border-dashed p-6">
              <p className="text-sm text-muted-foreground">
                Not an assignment yet — students can&apos;t submit a file for this assessment.
              </p>
              {canManageAssessment ? <CreateAssignmentDialog assessmentId={assessment.id} /> : null}
            </div>
          ) : (
            assessment.assignments.map((assignment) => (
              <div key={assignment.id} className="flex flex-col gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{assignment.title}</h2>
                  {assignment.description ? (
                    <p className="text-sm text-muted-foreground">{assignment.description}</p>
                  ) : null}
                  {assignment.dueDate ? (
                    <p className="text-xs text-muted-foreground">
                      Due {assignment.dueDate.toLocaleDateString()}
                    </p>
                  ) : null}
                </div>

                {assignment.submissions.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    No submissions yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {assignment.submissions.map((submission) => (
                      <li
                        key={submission.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                      >
                        <div>
                          <p className="text-sm font-medium">{submission.student.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            Submitted {submission.submittedAt.toLocaleString()}
                            {assignment.dueDate && submission.submittedAt > assignment.dueDate ? (
                              <Badge variant="destructive" className="ml-2">
                                Late
                              </Badge>
                            ) : null}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {submission.file ? (
                            <DownloadReportLink
                              href={`/api/files/assignment-submission/${submission.id}`}
                              label="File"
                            />
                          ) : null}
                          {canEnterMarks ? (
                            <GradeSubmissionForm
                              defaultMarks={submission.marksObtained?.toString()}
                              defaultFeedback={submission.feedback ?? ""}
                              onGrade={async (formData) => {
                                "use server";
                                await gradeAssignmentSubmission(assessment.id, submission.id, formData);
                              }}
                            />
                          ) : submission.marksObtained !== null ? (
                            <span className="text-sm">{submission.marksObtained.toString()}</span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
