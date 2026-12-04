import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { CoPoMappingReport } from "@/lib/pdf/reports/co-po-mapping-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ subjectId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.OBE_MAPPING_MANAGE,
    PERMISSIONS.REPORTS_GENERATE,
  ]);

  const { subjectId } = await params;
  const kind = new URL(request.url).searchParams.get("kind") === "PSO" ? "PSO" : "PO";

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
          include: { poMappings: true, psoMappings: true },
          orderBy: { code: "asc" },
        },
      },
    }),
    getCurrentInstitution(),
  ]);

  if (!subject || !institution) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const frameworkVersion = await prisma.outcomeFrameworkVersion.findFirst({
    where: { programmeId: subject.programmeId },
    include: { programmeOutcomes: true, programmeSpecificOutcomes: true },
    orderBy: { createdAt: "desc" },
  });

  if (!frameworkVersion) {
    return NextResponse.json({ error: "No outcome framework version for this programme yet." }, { status: 404 });
  }

  const outcomeCodes =
    kind === "PO"
      ? frameworkVersion.programmeOutcomes.map((po) => ({ id: po.id, code: po.code }))
      : frameworkVersion.programmeSpecificOutcomes.map((pso) => ({ id: pso.id, code: pso.code }));

  const cellValues: Record<string, number> = {};
  for (const co of subject.courseOutcomes) {
    if (kind === "PO") {
      for (const m of co.poMappings) cellValues[`${co.id}:${m.programmeOutcomeId}`] = m.strength;
    } else {
      for (const m of co.psoMappings) cellValues[`${co.id}:${m.programmeSpecificOutcomeId}`] = m.strength;
    }
  }

  return streamPdfReport({
    document: CoPoMappingReport({
      institution,
      subjectName: subject.name,
      subjectCode: subject.code,
      programmeName: subject.programme.name,
      frameworkVersionLabel: frameworkVersion.versionLabel,
      kind,
      coRows: subject.courseOutcomes.map((co) => ({ id: co.id, code: co.code })),
      outcomeCodes,
      cellValues,
    }),
    filename: `CO-${kind}-Mapping-${subject.code}.pdf`,
    reportType: `CO_${kind}_MAPPING`,
    generatedByUserId: user.id,
    parameters: { subjectId, kind },
  });
}
