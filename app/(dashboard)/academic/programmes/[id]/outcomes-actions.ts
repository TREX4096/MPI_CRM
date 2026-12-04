"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  FrameworkVersionFormSchema,
  ProgrammeOutcomeFormSchema,
  ProgrammeSpecificOutcomeFormSchema,
} from "@/lib/validations/outcome";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createFrameworkVersion(
  programmeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_PO_MANAGE);

  const parsed = FrameworkVersionFormSchema.safeParse({
    versionLabel: formData.get("versionLabel"),
    sessionId: formData.get("sessionId"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const version = await prisma.outcomeFrameworkVersion.create({
      data: {
        programmeId,
        versionLabel: parsed.data.versionLabel,
        sessionId: parsed.data.sessionId || null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "OUTCOME_FRAMEWORK_VERSION_CREATE",
      module: "obe",
      entityType: "OutcomeFrameworkVersion",
      entityId: version.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A framework version with that label already exists for this programme."
          : "Could not create the framework version.",
    };
  }

  revalidatePath(`/academic/programmes/${programmeId}`);
  return { status: "success" };
}

export async function createProgrammeOutcome(
  programmeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_PO_MANAGE);

  const parsed = ProgrammeOutcomeFormSchema.safeParse({
    frameworkVersionId: formData.get("frameworkVersionId"),
    code: formData.get("code"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const po = await prisma.programmeOutcome.create({
      data: { programmeId, ...parsed.data },
    });
    await recordAuditLog({
      userId: user.id,
      action: "PROGRAMME_OUTCOME_CREATE",
      module: "obe",
      entityType: "ProgrammeOutcome",
      entityId: po.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A PO with that code already exists in this framework version."
          : "Could not create the programme outcome.",
    };
  }

  revalidatePath(`/academic/programmes/${programmeId}`);
  return { status: "success" };
}

export async function createProgrammeSpecificOutcome(
  programmeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_PO_MANAGE);

  const parsed = ProgrammeSpecificOutcomeFormSchema.safeParse({
    frameworkVersionId: formData.get("frameworkVersionId"),
    code: formData.get("code"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const pso = await prisma.programmeSpecificOutcome.create({
      data: { programmeId, ...parsed.data },
    });
    await recordAuditLog({
      userId: user.id,
      action: "PROGRAMME_SPECIFIC_OUTCOME_CREATE",
      module: "obe",
      entityType: "ProgrammeSpecificOutcome",
      entityId: pso.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A PSO with that code already exists in this framework version."
          : "Could not create the programme specific outcome.",
    };
  }

  revalidatePath(`/academic/programmes/${programmeId}`);
  return { status: "success" };
}

type OutcomeKind = "po" | "pso";

async function transitionOutcome(
  kind: OutcomeKind,
  outcomeId: string,
  action: "submit" | "approve" | "reject",
) {
  const user = await requirePermission(PERMISSIONS.OBE_PO_MANAGE);

  const nextStatus: "SUBMITTED" | "APPROVED" | "REJECTED" =
    action === "submit" ? "SUBMITTED" : action === "approve" ? "APPROVED" : "REJECTED";

  const data =
    action === "approve"
      ? { status: nextStatus, approvedByUserId: user.id, approvedAt: new Date() }
      : { status: nextStatus };

  const programmeId =
    kind === "po"
      ? (await prisma.programmeOutcome.update({ where: { id: outcomeId }, data })).programmeId
      : (await prisma.programmeSpecificOutcome.update({ where: { id: outcomeId }, data }))
          .programmeId;

  await recordAuditLog({
    userId: user.id,
    action: `${kind.toUpperCase()}_${nextStatus}`,
    module: "obe",
    entityType: kind === "po" ? "ProgrammeOutcome" : "ProgrammeSpecificOutcome",
    entityId: outcomeId,
  });

  revalidatePath(`/academic/programmes/${programmeId}`);
}

export async function submitProgrammeOutcome(id: string) {
  await transitionOutcome("po", id, "submit");
}
export async function approveProgrammeOutcome(id: string) {
  await transitionOutcome("po", id, "approve");
}
export async function rejectProgrammeOutcome(id: string) {
  await transitionOutcome("po", id, "reject");
}
export async function submitProgrammeSpecificOutcome(id: string) {
  await transitionOutcome("pso", id, "submit");
}
export async function approveProgrammeSpecificOutcome(id: string) {
  await transitionOutcome("pso", id, "approve");
}
export async function rejectProgrammeSpecificOutcome(id: string) {
  await transitionOutcome("pso", id, "reject");
}
