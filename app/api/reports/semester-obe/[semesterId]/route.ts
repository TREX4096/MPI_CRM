import { NextResponse } from "next/server";
import { requireAnyPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { SemesterObeReport } from "@/lib/pdf/reports/semester-obe-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ semesterId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const { semesterId } = await params;

  const [semester, institution] = await Promise.all([
    prisma.semester.findUnique({
      where: { id: semesterId },
      include: {
        programme: true,
        session: true,
        subjects: {
          include: { courseOutcomes: { include: { coAttainmentResults: { orderBy: { createdAt: "desc" }, take: 1 } } } },
        },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!semester || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const rows = semester.subjects.map((subject) => {
    const calculated = subject.courseOutcomes.filter((co) => co.coAttainmentResults.length > 0);
    const avg =
      calculated.length > 0
        ? (
            calculated.reduce((sum, co) => sum + Number(co.coAttainmentResults[0].achievementPercent), 0) /
            calculated.length
          ).toFixed(2)
        : null;
    return {
      subjectCode: subject.code,
      subjectName: subject.name,
      coCount: subject.courseOutcomes.length,
      avgAchievementPercent: avg,
    };
  });

  const subjectsWithData = rows.filter((r) => r.avgAchievementPercent !== null);
  const overallAverage =
    subjectsWithData.length > 0
      ? (
          subjectsWithData.reduce((sum, r) => sum + Number(r.avgAchievementPercent), 0) /
          subjectsWithData.length
        ).toFixed(2)
      : null;

  return streamPdfReport({
    document: SemesterObeReport({
      institution,
      programmeName: semester.programme.name,
      semesterLabel: semester.name ?? `Semester ${semester.number}`,
      sessionName: semester.session.name,
      rows,
      overallAveragePercent: overallAverage,
    }),
    filename: `Semester-OBE-Report-${semester.name ?? semester.number}.pdf`,
    reportType: "SEMESTER_OBE",
    generatedByUserId: user.id,
    parameters: { semesterId },
  });
}
