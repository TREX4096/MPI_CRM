import { NextResponse } from "next/server";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { prisma } from "@/lib/prisma/client";
import { getCurrentInstitution } from "@/lib/academic/current-institution";
import { ImprovementReport } from "@/lib/pdf/reports/improvement-report";
import { streamPdfReport } from "@/lib/pdf/render-report";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ subjectId: string }> },
) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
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
            justifications: {
              include: {
                faculty: { select: { fullName: true } },
                hod: { select: { fullName: true } },
                improvementPlans: {
                  include: {
                    actions: {
                      include: { completionEvidence: { orderBy: { createdAt: "desc" } } },
                      orderBy: { createdAt: "asc" },
                    },
                  },
                  orderBy: { createdAt: "asc" },
                },
              },
              orderBy: { createdAt: "asc" },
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
    .filter((co) => co.justifications.length > 0)
    .map((co) => ({
      coCode: co.code,
      justifications: co.justifications.map((j) => ({
        observation: j.observation,
        reason: j.reason,
        status: j.status,
        facultyName: j.faculty.fullName,
        hodName: j.hod?.fullName ?? null,
        plans: j.improvementPlans.map((plan) => ({
          objective: plan.objective,
          proposedAction: plan.proposedAction,
          status: plan.status,
          actions: plan.actions.map((action) => ({
            description: action.description,
            evidence: action.completionEvidence.map((ev) => ({
              actionTaken: ev.actionTaken,
              verified: ev.hodApproved,
            })),
          })),
        })),
      })),
    }));

  if (rows.length === 0) {
    return NextResponse.json({ error: "No justifications recorded for this subject yet." }, { status: 404 });
  }

  return streamPdfReport({
    document: ImprovementReport({
      institution,
      subjectName: subject.name,
      subjectCode: subject.code,
      programmeName: subject.programme.name,
      rows,
    }),
    filename: `Improvement-Report-${subject.code}.pdf`,
    reportType: "IMPROVEMENT_REPORT",
    generatedByUserId: user.id,
    parameters: { subjectId },
  });
}
