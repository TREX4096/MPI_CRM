import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnAssessment } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { AssessmentMarksReport } from "@/lib/pdf/reports/assessment-marks-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ assessmentId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ASSESSMENT_CREATE,
    PERMISSIONS.MARKS_ENTER,
    PERMISSIONS.MARKS_PUBLISH,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const { assessmentId } = await params;

  if (!hasPermission(user, PERMISSIONS.REPORTS_GENERATE)) {
    try {
      await assertCanActOnAssessment(user, assessmentId);
    } catch {
      return NextResponse.json({ error: "Not authorized for this assessment." }, { status: 403 });
    }
  }

  const [assessment, institution] = await Promise.all([
    prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        category: true,
        questions: { orderBy: { code: "asc" } },
        subjectOffering: {
          include: {
            subject: true,
            studentEnrollments: { include: { student: true } },
          },
        },
        studentAssessments: { include: { questionMarks: true, student: true } },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!assessment || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const questionCodes = assessment.questions.map((q) => q.code);
  const marksByStudent = new Map(assessment.studentAssessments.map((sa) => [sa.studentId, sa]));

  const rows = assessment.subjectOffering.studentEnrollments.map((enrollment) => {
    const sa = marksByStudent.get(enrollment.studentId);
    const questionMarks: Record<string, string> = {};
    if (sa) {
      for (const qm of sa.questionMarks) {
        const question = assessment.questions.find((q) => q.id === qm.questionId);
        if (question) questionMarks[question.code] = qm.marksObtained.toString();
      }
    }
    return {
      studentName: enrollment.student.fullName,
      admissionNumber: enrollment.student.admissionNumber,
      status: sa?.status ?? "NOT_ASSESSED",
      totalMarks: sa?.totalMarks?.toString() ?? "—",
      questionMarks,
    };
  });

  return streamPdfReport({
    document: AssessmentMarksReport({
      institution,
      subjectName: assessment.subjectOffering.subject.name,
      subjectCode: assessment.subjectOffering.subject.code,
      assessmentName: assessment.name,
      categoryName: assessment.category.name,
      maxMarks: assessment.maxMarks.toString(),
      questionCodes,
      rows,
    }),
    filename: `Marks-${assessment.name.replace(/\s+/g, "-")}.pdf`,
    reportType: "ASSESSMENT_MARKS",
    generatedByUserId: user.id,
    parameters: { assessmentId },
  });
}
