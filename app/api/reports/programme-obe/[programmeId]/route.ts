import { NextResponse } from "next/server";
import { requireAnyPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { ProgrammeObeReport } from "@/lib/pdf/reports/programme-obe-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ programmeId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE,
    PERMISSIONS.OBE_PO_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const { programmeId } = await params;

  const [programme, institution, poResults, psoResults, subjects] = await Promise.all([
    prisma.programme.findUnique({
      where: { id: programmeId },
      include: {
        outcomeFrameworkVersions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { programmeOutcomes: true, programmeSpecificOutcomes: true },
        },
      },
    }),
    getCurrentInstitution(),
    prisma.pOAttainmentResult.findMany({ where: { programmeId }, orderBy: { createdAt: "desc" } }),
    prisma.pSOAttainmentResult.findMany({ where: { programmeId }, orderBy: { createdAt: "desc" } }),
    prisma.subject.findMany({
      where: { programmeId },
      include: { courseOutcomes: { include: { coAttainmentResults: { orderBy: { createdAt: "desc" }, take: 1 } } } },
      orderBy: { code: "asc" },
    }),
  ]);

  if (!programme || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const latestFramework = programme.outcomeFrameworkVersions[0];
  const poCodeById = new Map((latestFramework?.programmeOutcomes ?? []).map((po) => [po.id, po.code]));
  const psoCodeById = new Map((latestFramework?.programmeSpecificOutcomes ?? []).map((pso) => [pso.id, pso.code]));

  const latestPoRunId = poResults[0]?.runId;
  const latestPsoRunId = psoResults[0]?.runId;

  const poRows = poResults
    .filter((r) => r.runId === latestPoRunId)
    .map((r) => ({
      code: poCodeById.get(r.programmeOutcomeId) ?? r.programmeOutcomeId,
      directValue: r.directValue?.toString() ?? "—",
      indirectValue: r.indirectValue?.toString() ?? null,
      finalValue: r.finalValue.toString(),
    }));

  const psoRows = psoResults
    .filter((r) => r.runId === latestPsoRunId)
    .map((r) => ({
      code: psoCodeById.get(r.programmeSpecificOutcomeId) ?? r.programmeSpecificOutcomeId,
      directValue: r.directValue?.toString() ?? "—",
      indirectValue: r.indirectValue?.toString() ?? null,
      finalValue: r.finalValue.toString(),
    }));

  const subjectRows = subjects.map((subject) => {
    const calculated = subject.courseOutcomes.filter((co) => co.coAttainmentResults.length > 0);
    const avg =
      calculated.length > 0
        ? (
            calculated.reduce((sum, co) => sum + Number(co.coAttainmentResults[0].achievementPercent), 0) /
            calculated.length
          ).toFixed(2)
        : null;
    return { subjectCode: subject.code, subjectName: subject.name, avgAchievementPercent: avg };
  });

  if (poRows.length === 0 && psoRows.length === 0 && subjectRows.every((r) => r.avgAchievementPercent === null)) {
    return NextResponse.json({ error: "No attainment calculated for this programme yet." }, { status: 404 });
  }

  return streamPdfReport({
    document: ProgrammeObeReport({
      institution,
      programmeName: programme.name,
      poRows,
      psoRows,
      subjectRows,
    }),
    filename: `Programme-OBE-Report-${programme.code}.pdf`,
    reportType: "PROGRAMME_OBE",
    generatedByUserId: user.id,
    parameters: { programmeId },
  });
}
