import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { CourseFileReport } from "@/lib/pdf/reports/course-file-report";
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
          include: {
            poMappings: true,
            psoMappings: true,
            coAttainmentResults: { orderBy: { createdAt: "desc" }, take: 1 },
          },
          orderBy: { code: "asc" },
        },
        offerings: {
          include: {
            session: true,
            section: true,
            _count: { select: { studentEnrollments: true, assessments: true } },
          },
          orderBy: { session: { startDate: "desc" } },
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

  const poCellValues: Record<string, number> = {};
  const psoCellValues: Record<string, number> = {};
  for (const co of subject.courseOutcomes) {
    for (const m of co.poMappings) poCellValues[`${co.code}:${frameworkVersion?.programmeOutcomes.find((po) => po.id === m.programmeOutcomeId)?.code}`] = m.strength;
    for (const m of co.psoMappings) psoCellValues[`${co.code}:${frameworkVersion?.programmeSpecificOutcomes.find((pso) => pso.id === m.programmeSpecificOutcomeId)?.code}`] = m.strength;
  }

  return streamPdfReport({
    document: CourseFileReport({
      institution,
      subjectName: subject.name,
      subjectCode: subject.code,
      programmeName: subject.programme.name,
      credits: subject.credits?.toString() ?? "—",
      cos: subject.courseOutcomes.map((co) => ({
        code: co.code,
        description: co.description,
        bloomLevel: co.bloomLevel,
        status: co.status,
      })),
      poMapping: frameworkVersion
        ? {
            coRows: subject.courseOutcomes.map((co) => ({ code: co.code })),
            outcomeCodes: frameworkVersion.programmeOutcomes.map((po) => ({ code: po.code })),
            cellValues: poCellValues,
          }
        : null,
      psoMapping: frameworkVersion
        ? {
            coRows: subject.courseOutcomes.map((co) => ({ code: co.code })),
            outcomeCodes: frameworkVersion.programmeSpecificOutcomes.map((pso) => ({ code: pso.code })),
            cellValues: psoCellValues,
          }
        : null,
      attainment: subject.courseOutcomes
        .filter((co) => co.coAttainmentResults.length > 0)
        .map((co) => ({
          coCode: co.code,
          achievementPercent: co.coAttainmentResults[0].achievementPercent.toString(),
          attainmentLevel: co.coAttainmentResults[0].attainmentLevel,
        })),
      offerings: subject.offerings.map((o) => ({
        sessionName: o.session.name,
        sectionName: o.section?.name ?? null,
        studentCount: o._count.studentEnrollments,
        assessmentCount: o._count.assessments,
      })),
    }),
    filename: `Course-File-${subject.code}.pdf`,
    reportType: "COURSE_FILE",
    generatedByUserId: user.id,
    parameters: { subjectId },
  });
}
