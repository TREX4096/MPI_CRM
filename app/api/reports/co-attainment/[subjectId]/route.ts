import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { CoAttainmentReport } from "@/lib/pdf/reports/co-attainment-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ subjectId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.OBE_MAPPING_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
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
        courseOutcomes: {
          where: { status: "APPROVED" },
          include: {
            coAttainmentResults: {
              include: { run: { include: { attainmentPolicyVersion: true } } },
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
          orderBy: { code: "asc" },
        },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!subject || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const rows = subject.courseOutcomes
    .filter((co) => co.coAttainmentResults.length > 0)
    .map((co) => {
      const result = co.coAttainmentResults[0];
      return {
        code: co.code,
        description: co.description,
        achievementPercent: result.achievementPercent.toString(),
        attainmentLevel: result.attainmentLevel,
        approvalState: result.approvalState,
        policyVersionLabel: result.run.attainmentPolicyVersion.versionLabel,
        calculatedAt: result.createdAt.toLocaleString(),
      };
    });

  if (rows.length === 0) {
    return NextResponse.json({ error: "No calculated CO attainment for this subject yet." }, { status: 404 });
  }

  return streamPdfReport({
    document: CoAttainmentReport({
      institution,
      subjectName: subject.name,
      subjectCode: subject.code,
      programmeName: subject.programme.name,
      rows,
    }),
    filename: `CO-Attainment-${subject.code}.pdf`,
    reportType: "CO_ATTAINMENT",
    generatedByUserId: user.id,
    parameters: { subjectId },
  });
}
