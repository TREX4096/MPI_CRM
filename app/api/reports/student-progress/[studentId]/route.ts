import { NextResponse } from "next/server";
import { requireUser, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { isAdminTier } from "@/lib/academic/faculty-scope";
import { getOwnStudent } from "@/lib/academic/student-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { StudentProgressReport } from "@/lib/pdf/reports/student-progress-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ studentId: string }> },
) {
  const user = await requireUser();
  const { studentId } = await params;

  const ownStudent = await getOwnStudent(user);
  const allowed =
    isAdminTier(user) || hasPermission(user, PERMISSIONS.REPORTS_GENERATE) || ownStudent?.id === studentId;
  if (!allowed) {
    return NextResponse.json({ error: "Not authorized for this student." }, { status: 403 });
  }

  const [student, institution] = await Promise.all([
    prisma.student.findUnique({
      where: { id: studentId },
      include: {
        programme: true,
        enrollments: {
          include: {
            subjectOffering: {
              include: {
                subject: true,
                session: true,
                attendanceSessions: { include: { records: { where: { studentId }, include: { status: true } } } },
                assessments: {
                  where: { status: "APPROVED" },
                  include: { studentAssessments: { where: { studentId } } },
                },
              },
            },
          },
        },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!student || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const rows = student.enrollments.map((enrollment) => {
    const offering = enrollment.subjectOffering;
    const sessions = offering.attendanceSessions;
    const markedCount = sessions.filter((s) => s.records.length > 0).length;
    const presentCount = sessions.filter((s) => s.records[0]?.status.countsAsPresent).length;
    const attendancePercent =
      markedCount > 0 ? `${Math.round((presentCount / markedCount) * 100)}%` : "—";

    const results = offering.assessments
      .filter((a) => a.studentAssessments.length > 0)
      .map((a) => ({
        assessmentName: a.name,
        totalMarks: a.studentAssessments[0].totalMarks?.toString() ?? "—",
        maxMarks: a.maxMarks.toString(),
      }));

    return {
      subjectCode: offering.subject.code,
      subjectName: offering.subject.name,
      sessionName: offering.session.name,
      attendancePercent,
      results,
    };
  });

  return streamPdfReport({
    document: StudentProgressReport({
      institution,
      studentName: student.fullName,
      admissionNumber: student.admissionNumber,
      programmeName: student.programme.name,
      rows,
    }),
    filename: `Progress-${student.admissionNumber}.pdf`,
    reportType: "STUDENT_PROGRESS",
    generatedByUserId: user.id,
    parameters: { studentId },
  });
}
