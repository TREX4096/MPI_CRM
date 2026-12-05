"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  calculateFinalAttainment,
  calculateWeightedOutcomeAttainment,
  calculateIndirectAttainment,
} from "@/lib/attainment/engine";
import { ATTAINMENT_FORMULA_VERSION } from "@/lib/attainment/policy-defaults";
import type { AttainmentPolicyConfig, IndirectRatingAnswer } from "@/lib/attainment/types";

/**
 * Indirect evidence for one PO/PSO: every rating-type answer across every
 * feedback form linked to it (PLAN.md 16, new-doc section 19). A form with
 * no linked outcome never contributes -- see FeedbackForm's own doc
 * comment in schema.prisma.
 */
async function getIndirectPercentForOutcome(
  outcomeField: "programmeOutcomeId" | "programmeSpecificOutcomeId",
  outcomeId: string,
  roundingDecimalPlaces: number,
) {
  const forms = await prisma.feedbackForm.findMany({
    where: { [outcomeField]: outcomeId },
    include: {
      questions: {
        where: { type: "rating" },
        include: { options: true, answers: true },
      },
    },
  });

  const ratingAnswers: IndirectRatingAnswer[] = [];
  for (const form of forms) {
    for (const question of form.questions) {
      const maxOptionValueForQuestion = Math.max(0, ...question.options.map((o) => o.value ?? 0));
      if (maxOptionValueForQuestion === 0) continue;
      for (const answer of question.answers) {
        const option = question.options.find((o) => o.id === answer.optionId);
        if (option?.value == null) continue;
        ratingAnswers.push({ optionValue: option.value, maxOptionValueForQuestion });
      }
    }
  }

  return calculateIndirectAttainment(ratingAnswers, roundingDecimalPlaces);
}

async function getApprovedPolicy(programmeId: string) {
  const policyVersion = await prisma.attainmentPolicyVersion.findFirst({
    where: { status: "APPROVED", attainmentPolicy: { programmeId } },
    orderBy: { createdAt: "desc" },
  });
  if (!policyVersion) {
    throw new Error("No approved attainment policy for this programme yet.");
  }
  return { policyVersion, config: policyVersion.config as unknown as AttainmentPolicyConfig };
}

async function latestCoAchievementPercent(courseOutcomeId: string) {
  const result = await prisma.cOAttainmentResult.findFirst({
    where: { courseOutcomeId },
    orderBy: { createdAt: "desc" },
  });
  return result ? Number(result.achievementPercent) : null;
}

/**
 * PO_j = SUM(CO_i x M_ij) / SUM(M_ij) over every CO mapped to this PO
 * across the whole programme (PLAN.md 15.1) -- only COs that have
 * actually been calculated contribute; an unmapped-or-uncalculated CO
 * is skipped, never assumed to be 0.
 */
export async function calculateProgrammeOutcomeAttainment(programmeId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_CALCULATE);
  const { policyVersion, config } = await getApprovedPolicy(programmeId);

  const frameworkVersion = await prisma.outcomeFrameworkVersion.findFirst({
    where: { programmeId },
    orderBy: { createdAt: "desc" },
  });
  if (!frameworkVersion) throw new Error("No outcome framework version for this programme yet.");

  const pos = await prisma.programmeOutcome.findMany({
    where: { frameworkVersionId: frameworkVersion.id },
  });
  if (pos.length === 0) throw new Error("No Programme Outcomes defined yet.");

  const run = await prisma.attainmentCalculationRun.create({
    data: {
      attainmentPolicyVersionId: policyVersion.id,
      calculatedByUserId: user.id,
      formulaVersion: ATTAINMENT_FORMULA_VERSION,
    },
  });

  const calculatedPoIds: string[] = [];

  for (const po of pos) {
    const mappings = await prisma.cOPOMap.findMany({
      where: { programmeOutcomeId: po.id, strength: { gt: 0 } },
    });
    const contributions = [];
    for (const mapping of mappings) {
      const achievement = await latestCoAchievementPercent(mapping.courseOutcomeId);
      if (achievement === null) continue;
      contributions.push({ outcomeAchievementPercent: achievement, mappingStrength: mapping.strength });
    }
    if (contributions.length === 0) continue;

    const { value } = calculateWeightedOutcomeAttainment(contributions, config.roundingDecimalPlaces);
    const { indirectPercent } = await getIndirectPercentForOutcome(
      "programmeOutcomeId",
      po.id,
      config.roundingDecimalPlaces,
    );
    const { finalPercent } = calculateFinalAttainment(value, indirectPercent, config);

    await prisma.pOAttainmentResult.create({
      data: {
        runId: run.id,
        programmeOutcomeId: po.id,
        programmeId,
        directValue: value,
        indirectValue: indirectPercent,
        finalValue: finalPercent,
      },
    });
    await prisma.attainmentSourceRecord.create({
      data: { runId: run.id, entityType: "ProgrammeOutcome", entityId: po.id },
    });
    calculatedPoIds.push(po.id);
  }

  if (calculatedPoIds.length === 0) {
    await prisma.attainmentCalculationRun.delete({ where: { id: run.id } });
    throw new Error("None of the mapped COs have been calculated yet -- calculate CO attainment first.");
  }

  const olderSourceRecords = await prisma.attainmentSourceRecord.findMany({
    where: { entityType: "ProgrammeOutcome", entityId: { in: calculatedPoIds }, runId: { not: run.id } },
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
    action: "PO_ATTAINMENT_CALCULATE",
    module: "attainment",
    entityType: "AttainmentCalculationRun",
    entityId: run.id,
    changeSummary: { programmeId, poCount: calculatedPoIds.length },
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
}

export async function calculateProgrammeSpecificOutcomeAttainment(programmeId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_CALCULATE);
  const { policyVersion, config } = await getApprovedPolicy(programmeId);

  const frameworkVersion = await prisma.outcomeFrameworkVersion.findFirst({
    where: { programmeId },
    orderBy: { createdAt: "desc" },
  });
  if (!frameworkVersion) throw new Error("No outcome framework version for this programme yet.");

  const psos = await prisma.programmeSpecificOutcome.findMany({
    where: { frameworkVersionId: frameworkVersion.id },
  });
  if (psos.length === 0) throw new Error("No Programme Specific Outcomes defined yet.");

  const run = await prisma.attainmentCalculationRun.create({
    data: {
      attainmentPolicyVersionId: policyVersion.id,
      calculatedByUserId: user.id,
      formulaVersion: ATTAINMENT_FORMULA_VERSION,
    },
  });

  const calculatedPsoIds: string[] = [];

  for (const pso of psos) {
    const mappings = await prisma.cOPSOMap.findMany({
      where: { programmeSpecificOutcomeId: pso.id, strength: { gt: 0 } },
    });
    const contributions = [];
    for (const mapping of mappings) {
      const achievement = await latestCoAchievementPercent(mapping.courseOutcomeId);
      if (achievement === null) continue;
      contributions.push({ outcomeAchievementPercent: achievement, mappingStrength: mapping.strength });
    }
    if (contributions.length === 0) continue;

    const { value } = calculateWeightedOutcomeAttainment(contributions, config.roundingDecimalPlaces);
    const { indirectPercent } = await getIndirectPercentForOutcome(
      "programmeSpecificOutcomeId",
      pso.id,
      config.roundingDecimalPlaces,
    );
    const { finalPercent } = calculateFinalAttainment(value, indirectPercent, config);

    await prisma.pSOAttainmentResult.create({
      data: {
        runId: run.id,
        programmeSpecificOutcomeId: pso.id,
        programmeId,
        directValue: value,
        indirectValue: indirectPercent,
        finalValue: finalPercent,
      },
    });
    await prisma.attainmentSourceRecord.create({
      data: { runId: run.id, entityType: "ProgrammeSpecificOutcome", entityId: pso.id },
    });
    calculatedPsoIds.push(pso.id);
  }

  if (calculatedPsoIds.length === 0) {
    await prisma.attainmentCalculationRun.delete({ where: { id: run.id } });
    throw new Error("None of the mapped COs have been calculated yet -- calculate CO attainment first.");
  }

  const olderSourceRecords = await prisma.attainmentSourceRecord.findMany({
    where: {
      entityType: "ProgrammeSpecificOutcome",
      entityId: { in: calculatedPsoIds },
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
    action: "PSO_ATTAINMENT_CALCULATE",
    module: "attainment",
    entityType: "AttainmentCalculationRun",
    entityId: run.id,
    changeSummary: { programmeId, psoCount: calculatedPsoIds.length },
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
}

export async function approveOutcomeAttainmentResult(
  programmeId: string,
  kind: "po" | "pso",
  resultId: string,
) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  if (kind === "po") {
    await prisma.pOAttainmentResult.update({
      where: { id: resultId },
      data: { approvalState: "APPROVED" },
    });
  } else {
    await prisma.pSOAttainmentResult.update({
      where: { id: resultId },
      data: { approvalState: "APPROVED" },
    });
  }

  await recordAuditLog({
    userId: user.id,
    action: `${kind.toUpperCase()}_ATTAINMENT_APPROVE`,
    module: "attainment",
    entityType: kind === "po" ? "POAttainmentResult" : "PSOAttainmentResult",
    entityId: resultId,
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
}
