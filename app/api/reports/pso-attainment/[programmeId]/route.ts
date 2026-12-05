import { NextResponse } from "next/server";
import { requireAnyPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { OutcomeAttainmentReport } from "@/lib/pdf/reports/outcome-attainment-report";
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

  const [programme, institution] = await Promise.all([
    prisma.programme.findUnique({
      where: { id: programmeId },
      include: {
        outcomeFrameworkVersions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            programmeSpecificOutcomes: {
              include: {
                attainmentResults: {
                  include: { run: { include: { attainmentPolicyVersion: true } } },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                },
              },
              orderBy: { code: "asc" },
            },
          },
        },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!programme || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const frameworkVersion = programme.outcomeFrameworkVersions[0];
  const rows = (frameworkVersion?.programmeSpecificOutcomes ?? [])
    .filter((pso) => pso.attainmentResults.length > 0)
    .map((pso) => {
      const result = pso.attainmentResults[0];
      return {
        code: pso.code,
        directValue: result.directValue?.toString() ?? "—",
        indirectValue: result.indirectValue?.toString() ?? null,
        finalValue: result.finalValue.toString(),
        approvalState: result.approvalState,
        policyVersionLabel: result.run.attainmentPolicyVersion.versionLabel,
        calculatedAt: result.createdAt.toLocaleString(),
      };
    });

  if (rows.length === 0) {
    return NextResponse.json({ error: "No calculated PSO attainment for this programme yet." }, { status: 404 });
  }

  return streamPdfReport({
    document: OutcomeAttainmentReport({
      institution,
      kind: "PSO",
      programmeName: programme.name,
      rows,
    }),
    filename: `PSO-Attainment-${programme.code}.pdf`,
    reportType: "PSO_ATTAINMENT",
    generatedByUserId: user.id,
    parameters: { programmeId },
  });
}
