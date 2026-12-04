import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnOffering } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { AttendanceReport } from "@/lib/pdf/reports/attendance-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ offeringId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ATTENDANCE_MARK,
    PERMISSIONS.ATTENDANCE_APPROVE_CORRECTION,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const { offeringId } = await params;

  if (!hasPermission(user, PERMISSIONS.REPORTS_GENERATE)) {
    try {
      await assertCanActOnOffering(user, offeringId);
    } catch {
      return NextResponse.json({ error: "Not authorized for this offering." }, { status: 403 });
    }
  }

  const [offering, institution] = await Promise.all([
    prisma.subjectOffering.findUnique({
      where: { id: offeringId },
      include: {
        subject: true,
        session: true,
        studentEnrollments: { include: { student: true } },
        attendanceSessions: {
          include: { records: { include: { status: true } } },
          orderBy: { sessionDate: "asc" },
        },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!offering || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const sessionDates = offering.attendanceSessions.map((s) => s.sessionDate.toLocaleDateString());

  const rows = offering.studentEnrollments.map((enrollment) => {
    const byDate: Record<string, string> = {};
    let presentCount = 0;
    let markedCount = 0;
    offering.attendanceSessions.forEach((session, i) => {
      const record = session.records.find((r) => r.studentId === enrollment.studentId);
      if (record) {
        byDate[sessionDates[i]] = record.status.countsAsPresent ? "P" : "A";
        markedCount += 1;
        if (record.status.countsAsPresent) presentCount += 1;
      }
    });
    return {
      studentName: enrollment.student.fullName,
      admissionNumber: enrollment.student.admissionNumber,
      percent: markedCount > 0 ? Math.round((presentCount / markedCount) * 100).toString() : "—",
      byDate,
    };
  });

  return streamPdfReport({
    document: AttendanceReport({
      institution,
      subjectName: offering.subject.name,
      subjectCode: offering.subject.code,
      sessionName: offering.session.name,
      sessionDates,
      rows,
    }),
    filename: `Attendance-${offering.subject.code}.pdf`,
    reportType: "ATTENDANCE",
    generatedByUserId: user.id,
    parameters: { offeringId },
  });
}
