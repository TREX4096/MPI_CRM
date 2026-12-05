import { NextResponse } from "next/server";
import { requireAnyPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { InstitutionalObeReport } from "@/lib/pdf/reports/institutional-obe-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

function averageOfLatestRun(results: { runId: string; createdAt: Date; finalValue: unknown }[]) {
  if (results.length === 0) return null;
  const latestRunId = results[0].runId;
  const latest = results.filter((r) => r.runId === latestRunId);
  const average = latest.reduce((sum, r) => sum + Number(r.finalValue), 0) / latest.length;
  return average.toFixed(2);
}

export async function GET() {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE,
    PERMISSIONS.OBE_PO_MANAGE,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const institution = await getCurrentInstitution();
  if (!institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const programmes = await prisma.programme.findMany({
    where: { institutionId: institution.id, isActive: true },
    orderBy: { name: "asc" },
  });

  const rows = await Promise.all(
    programmes.map(async (programme) => {
      const [poResults, psoResults, subjects] = await Promise.all([
        prisma.pOAttainmentResult.findMany({
          where: { programmeId: programme.id },
          orderBy: { createdAt: "desc" },
          select: { runId: true, createdAt: true, finalValue: true },
        }),
        prisma.pSOAttainmentResult.findMany({
          where: { programmeId: programme.id },
          orderBy: { createdAt: "desc" },
          select: { runId: true, createdAt: true, finalValue: true },
        }),
        prisma.subject.findMany({
          where: { programmeId: programme.id },
          include: { courseOutcomes: { include: { coAttainmentResults: { take: 1 } } } },
        }),
      ]);

      const subjectsWithCoAttainment = subjects.filter((s) =>
        s.courseOutcomes.some((co) => co.coAttainmentResults.length > 0),
      ).length;

      return {
        programmeName: programme.name,
        avgPoFinalPercent: averageOfLatestRun(poResults),
        avgPsoFinalPercent: averageOfLatestRun(psoResults),
        subjectsWithCoAttainment,
        totalSubjects: subjects.length,
      };
    }),
  );

  return streamPdfReport({
    document: InstitutionalObeReport({ institution, rows }),
    filename: "Institutional-OBE-Report.pdf",
    reportType: "INSTITUTIONAL_OBE",
    generatedByUserId: user.id,
  });
}
