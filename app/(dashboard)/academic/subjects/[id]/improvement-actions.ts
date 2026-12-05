"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  JustificationFormSchema,
  ImprovementPlanFormSchema,
  ImprovementActionFormSchema,
  CompletionEvidenceFormSchema,
} from "@/lib/validations/improvement";
import { assertCanActOnCourseOutcome } from "@/lib/academic/faculty-scope";
import { createNotification } from "@/lib/notifications/create";
import type { SimpleFormState } from "./outcomes-actions";

async function getSubjectIdForCourseOutcome(courseOutcomeId: string) {
  const co = await prisma.courseOutcome.findUniqueOrThrow({
    where: { id: courseOutcomeId },
    select: { subjectId: true },
  });
  return co.subjectId;
}

export async function createJustification(
  courseOutcomeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  try {
    await assertCanActOnCourseOutcome(user, courseOutcomeId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this course outcome.",
    };
  }

  const parsed = JustificationFormSchema.safeParse({
    courseOutcomeId,
    observation: formData.get("observation"),
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const justification = await prisma.justification.create({
    data: {
      courseOutcomeId,
      facultyUserId: user.id,
      observation: parsed.data.observation,
      reason: parsed.data.reason || null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "JUSTIFICATION_CREATE",
    module: "obe",
    entityType: "Justification",
    entityId: justification.id,
  });

  revalidatePath(`/academic/subjects/${await getSubjectIdForCourseOutcome(courseOutcomeId)}`);
  return { status: "success" };
}

async function transitionJustification(id: string, action: "submit" | "approve" | "reject") {
  if (action === "submit") {
    const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
    const justification = await prisma.justification.findUniqueOrThrow({ where: { id } });
    if (justification.courseOutcomeId) {
      await assertCanActOnCourseOutcome(user, justification.courseOutcomeId);
    }
    await prisma.justification.update({ where: { id }, data: { status: "SUBMITTED" } });
    await recordAuditLog({
      userId: user.id,
      action: "JUSTIFICATION_SUBMITTED",
      module: "obe",
      entityType: "Justification",
      entityId: id,
    });
    revalidatePath(`/academic/subjects/${await getSubjectIdForCourseOutcome(justification.courseOutcomeId!)}`);
    return;
  }

  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_APPROVE);
  const justification = await prisma.justification.findUniqueOrThrow({ where: { id } });
  const nextStatus = action === "approve" ? "APPROVED" : "REJECTED";
  await prisma.justification.update({
    where: { id },
    data: { status: nextStatus, hodUserId: user.id },
  });
  await recordAuditLog({
    userId: user.id,
    action: `JUSTIFICATION_${nextStatus}`,
    module: "obe",
    entityType: "Justification",
    entityId: id,
  });

  if (justification.facultyUserId !== user.id) {
    await createNotification({
      userId: justification.facultyUserId,
      type: `JUSTIFICATION_${nextStatus}`,
      title: `Your justification was ${nextStatus.toLowerCase()}`,
      linkPath: justification.courseOutcomeId
        ? `/academic/subjects/${await getSubjectIdForCourseOutcome(justification.courseOutcomeId)}`
        : undefined,
    });
  }

  if (justification.courseOutcomeId) {
    revalidatePath(`/academic/subjects/${await getSubjectIdForCourseOutcome(justification.courseOutcomeId)}`);
  }
}

export async function submitJustification(id: string) {
  await transitionJustification(id, "submit");
}
export async function approveJustification(id: string) {
  await transitionJustification(id, "approve");
}
export async function rejectJustification(id: string) {
  await transitionJustification(id, "reject");
}

export async function createImprovementPlan(
  justificationId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  const justification = await prisma.justification.findUniqueOrThrow({ where: { id: justificationId } });
  if (justification.status !== "APPROVED") {
    return { status: "error", fieldErrors: {}, formError: "The justification must be approved first." };
  }
  if (justification.courseOutcomeId) {
    try {
      await assertCanActOnCourseOutcome(user, justification.courseOutcomeId);
    } catch (error) {
      return {
        status: "error",
        fieldErrors: {},
        formError: error instanceof Error ? error.message : "Not authorized for this course outcome.",
      };
    }
  }

  const parsed = ImprovementPlanFormSchema.safeParse({
    justificationId,
    objective: formData.get("objective"),
    proposedAction: formData.get("proposedAction"),
    targetDate: formData.get("targetDate") || undefined,
    expectedResult: formData.get("expectedResult") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const plan = await prisma.improvementPlan.create({
    data: {
      justificationId,
      objective: parsed.data.objective,
      proposedAction: parsed.data.proposedAction,
      targetDate: parsed.data.targetDate ? new Date(parsed.data.targetDate) : null,
      expectedResult: parsed.data.expectedResult || null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "IMPROVEMENT_PLAN_CREATE",
    module: "obe",
    entityType: "ImprovementPlan",
    entityId: plan.id,
  });

  if (justification.courseOutcomeId) {
    revalidatePath(`/academic/subjects/${await getSubjectIdForCourseOutcome(justification.courseOutcomeId)}`);
  }
  return { status: "success" };
}

async function getSubjectIdForPlan(planId: string) {
  const plan = await prisma.improvementPlan.findUniqueOrThrow({
    where: { id: planId },
    select: { justification: { select: { courseOutcomeId: true } } },
  });
  return plan.justification.courseOutcomeId
    ? getSubjectIdForCourseOutcome(plan.justification.courseOutcomeId)
    : null;
}

async function transitionImprovementPlan(id: string, action: "submit" | "approve" | "reject") {
  if (action === "submit") {
    const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
    await prisma.improvementPlan.update({ where: { id }, data: { status: "SUBMITTED" } });
    await recordAuditLog({
      userId: user.id,
      action: "IMPROVEMENT_PLAN_SUBMITTED",
      module: "obe",
      entityType: "ImprovementPlan",
      entityId: id,
    });
  } else {
    const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_APPROVE);
    const nextStatus = action === "approve" ? "APPROVED" : "REJECTED";
    await prisma.improvementPlan.update({ where: { id }, data: { status: nextStatus } });
    await recordAuditLog({
      userId: user.id,
      action: `IMPROVEMENT_PLAN_${nextStatus}`,
      module: "obe",
      entityType: "ImprovementPlan",
      entityId: id,
    });
  }
  const subjectId = await getSubjectIdForPlan(id);
  if (subjectId) revalidatePath(`/academic/subjects/${subjectId}`);
}

export async function submitImprovementPlan(id: string) {
  await transitionImprovementPlan(id, "submit");
}
export async function approveImprovementPlan(id: string) {
  await transitionImprovementPlan(id, "approve");
}
export async function rejectImprovementPlan(id: string) {
  await transitionImprovementPlan(id, "reject");
}

export async function createImprovementAction(
  improvementPlanId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  const plan = await prisma.improvementPlan.findUniqueOrThrow({ where: { id: improvementPlanId } });
  if (plan.status !== "APPROVED") {
    return { status: "error", fieldErrors: {}, formError: "The improvement plan must be approved first." };
  }

  const parsed = ImprovementActionFormSchema.safeParse({
    improvementPlanId,
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const action = await prisma.improvementAction.create({
    data: {
      improvementPlanId,
      description: parsed.data.description,
      responsibleUserId: user.id,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "IMPROVEMENT_ACTION_CREATE",
    module: "obe",
    entityType: "ImprovementAction",
    entityId: action.id,
  });

  const subjectId = await getSubjectIdForPlan(improvementPlanId);
  if (subjectId) revalidatePath(`/academic/subjects/${subjectId}`);
  return { status: "success" };
}

export async function createCompletionEvidence(
  improvementActionId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);

  const parsed = CompletionEvidenceFormSchema.safeParse({
    improvementActionId,
    actionTaken: formData.get("actionTaken"),
    implementationDate: formData.get("implementationDate") || undefined,
    outcomeObservation: formData.get("outcomeObservation") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const evidence = await prisma.completionEvidence.create({
    data: {
      improvementActionId,
      actionTaken: parsed.data.actionTaken,
      implementationDate: parsed.data.implementationDate ? new Date(parsed.data.implementationDate) : null,
      outcomeObservation: parsed.data.outcomeObservation || null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "COMPLETION_EVIDENCE_CREATE",
    module: "obe",
    entityType: "CompletionEvidence",
    entityId: evidence.id,
  });

  const action = await prisma.improvementAction.findUniqueOrThrow({
    where: { id: improvementActionId },
    select: { improvementPlanId: true },
  });
  const subjectId = await getSubjectIdForPlan(action.improvementPlanId);
  if (subjectId) revalidatePath(`/academic/subjects/${subjectId}`);
  return { status: "success" };
}

export async function approveCompletionEvidence(evidenceId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  const evidence = await prisma.completionEvidence.update({
    where: { id: evidenceId },
    data: { hodApproved: true, approvedAt: new Date() },
    include: { improvementAction: { select: { improvementPlanId: true } } },
  });

  await recordAuditLog({
    userId: user.id,
    action: "COMPLETION_EVIDENCE_APPROVED",
    module: "obe",
    entityType: "CompletionEvidence",
    entityId: evidenceId,
  });

  const subjectId = await getSubjectIdForPlan(evidence.improvementAction.improvementPlanId);
  if (subjectId) revalidatePath(`/academic/subjects/${subjectId}`);
}
