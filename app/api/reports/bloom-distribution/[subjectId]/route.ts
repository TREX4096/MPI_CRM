import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { BloomDistributionReport, BLOOM_LEVELS } from "@/lib/pdf/reports/bloom-distribution-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ subjectId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.ASSESSMENT_CREATE,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const { subjectId } = await params;

  if (!hasPermission(user, PERMISSIONS.REPORTS_GENERATE)) {
    try {
      await assertCanActOnSubject(user, subjectId);
    } catch {
      return NextResponse.json({ error: "Not authorized for this subject." }, { status: 403 });
    }
  }

  const [subject, institution] = await Promise.all([
    prisma.subject.findUnique({
      where: { id: subjectId },
      include: {
        programme: true,
        courseOutcomes: { select: { bloomLevel: true } },
        questions: { select: { bloomLevel: true } },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!subject || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const cosWithBloom = subject.courseOutcomes.filter((co) => co.bloomLevel !== null);
  const questionsWithBloom = subject.questions.filter((q) => q.bloomLevel !== null);

  if (cosWithBloom.length === 0 && questionsWithBloom.length === 0) {
    return NextResponse.json(
      { error: "No course outcomes or questions have a Bloom level assigned yet." },
      { status: 404 },
    );
  }

  const rows = BLOOM_LEVELS.map((level) => ({
    level,
    coCount: cosWithBloom.filter((co) => co.bloomLevel === level).length,
    questionCount: questionsWithBloom.filter((q) => q.bloomLevel === level).length,
  }));

  return streamPdfReport({
    document: BloomDistributionReport({
      institution,
      subjectName: subject.name,
      subjectCode: subject.code,
      programmeName: subject.programme.name,
      rows,
      totalCos: cosWithBloom.length,
      totalQuestions: questionsWithBloom.length,
    }),
    filename: `Bloom-Distribution-${subject.code}.pdf`,
    reportType: "BLOOM_DISTRIBUTION",
    generatedByUserId: user.id,
    parameters: { subjectId },
  });
}
