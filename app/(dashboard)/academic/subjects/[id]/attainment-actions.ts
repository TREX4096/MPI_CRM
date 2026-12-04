"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { calculateCoAchievement } from "@/lib/attainment/engine";
import { ATTAINMENT_FORMULA_VERSION } from "@/lib/attainment/policy-defaults";
import type { AttainmentPolicyConfig, ParticipationStatus, StudentCoInput } from "@/lib/attainment/types";

/**
 * Computes and stores CO Direct Attainment for every APPROVED course
 * outcome of this subject, scoped to one session (PLAN.md section 14).
 * Only approved COs count -- an unapproved CO is still a draft, and
 * PLAN.md 9.3 says an approved version should be frozen for the relevant
 * offering, not recalculated against a moving target.
 */
export async function calculateCoAttainment(subjectId: string, sessionId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_CALCULATE);

  const subject = await prisma.subject.findUniqueOrThrow({ where: { id: subjectId } });

  const policyVersion = await prisma.attainmentPolicyVersion.findFirst({
    where: {
      status: "APPROVED",
      attainmentPolicy: { programmeId: subject.programmeId },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!policyVersion) {
    throw new Error(
      "No approved attainment policy for this programme yet. Approve one on the programme's page first.",
    );
  }
  const policy = policyVersion.config as unknown as AttainmentPolicyConfig;

  const approvedCOs = await prisma.courseOutcome.findMany({
    where: { subjectId, status: "APPROVED" },
  });
  if (approvedCOs.length === 0) {
    throw new Error("No approved course outcomes for this subject yet.");
  }

  const offerings = await prisma.subjectOffering.findMany({ where: { subjectId, sessionId } });
  if (offerings.length === 0) {
    throw new Error("No offering of this subject exists in the selected session.");
  }
  const offeringIds = offerings.map((o) => o.id);

  const enrollments = await prisma.studentEnrollment.findMany({
    where: { subjectOfferingId: { in: offeringIds } },
    distinct: ["studentId"],
  });
  const studentIds = enrollments.map((e) => e.studentId);

  const run = await prisma.attainmentCalculationRun.create({
    data: {
      attainmentPolicyVersionId: policyVersion.id,
      calculatedByUserId: user.id,
      formulaVersion: ATTAINMENT_FORMULA_VERSION,
    },
  });

  const calculatedCoIds: string[] = [];

  for (const co of approvedCOs) {
    const mappings = await prisma.questionOutcomeMapping.findMany({
      where: { courseOutcomeId: co.id, question: { assessment: { subjectOfferingId: { in: offeringIds } } } },
      include: { question: true },
    });
    if (mappings.length === 0) continue; // nothing assesses this CO in this session yet

    const maxMarksTotal = mappings.reduce((sum, m) => sum + Number(m.allocatedMarks), 0);
    const questionIds = mappings.map((m) => m.questionId);
    const assessmentIds = [
      ...new Set(mappings.map((m) => m.question.assessmentId).filter((id): id is string => !!id)),
    ];

    const students: StudentCoInput[] = [];
    for (const studentId of studentIds) {
      const marks = await prisma.studentQuestionMark.findMany({
        where: { questionId: { in: questionIds }, studentAssessment: { studentId } },
      });
      const studentAssessments = await prisma.studentAssessment.findMany({
        where: { assessmentId: { in: assessmentIds }, studentId },
      });

      let marksObtained: number | null = null;
      let participationStatus: ParticipationStatus = "NOT_ASSESSED";

      if (marks.length > 0) {
        marksObtained = marks.reduce((sum, m) => sum + Number(m.marksObtained), 0);
        participationStatus = "PRESENT";
      } else {
        const nonPresent = studentAssessments.find((sa) => sa.status !== "PRESENT");
        if (nonPresent) participationStatus = nonPresent.status;
      }

      students.push({ studentId, marksObtained, maxMarks: maxMarksTotal, participationStatus });
    }

    const result = calculateCoAchievement(students, policy);

    await prisma.cOAttainmentResult.create({
      data: {
        runId: run.id,
        courseOutcomeId: co.id,
        achievementPercent: result.achievementPercent,
        attainmentLevel: result.attainmentLevel,
      },
    });
    await prisma.attainmentSourceRecord.create({
      data: { runId: run.id, entityType: "CourseOutcome", entityId: co.id },
    });
    calculatedCoIds.push(co.id);
  }

  if (calculatedCoIds.length === 0) {
    await prisma.attainmentCalculationRun.delete({ where: { id: run.id } });
    throw new Error(
      "None of this subject's approved COs have any mapped, assessed questions in this session yet.",
    );
  }

  // Supersede older runs that calculated any of the same COs.
  const olderSourceRecords = await prisma.attainmentSourceRecord.findMany({
    where: {
      entityType: "CourseOutcome",
      entityId: { in: calculatedCoIds },
      runId: { not: run.id },
    },
    select: { runId: true },
  });
  const olderRunIds = [...new Set(olderSourceRecords.map((r) => r.runId))];
  if (olderRunIds.length > 0) {
    await prisma.attainmentCalculationRun.updateMany({
      where: { id: { in: olderRunIds } },
      data: { isStale: true },
    });
  }

  await recordAuditLog({
    userId: user.id,
    action: "CO_ATTAINMENT_CALCULATE",
    module: "attainment",
    entityType: "AttainmentCalculationRun",
    entityId: run.id,
    changeSummary: { subjectId, sessionId, coCount: calculatedCoIds.length },
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
}

export async function approveCoAttainmentResult(subjectId: string, resultId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  const result = await prisma.cOAttainmentResult.update({
    where: { id: resultId },
    data: { approvalState: "APPROVED" },
  });

  await recordAuditLog({
    userId: user.id,
    action: "CO_ATTAINMENT_APPROVE",
    module: "attainment",
    entityType: "COAttainmentResult",
    entityId: result.id,
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
}
