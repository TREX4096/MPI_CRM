"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { CourseOutcomeFormSchema, MappingCellSchema } from "@/lib/validations/outcome";
import { assertCanActOnSubject, assertCanActOnCourseOutcome, isAdminTier } from "@/lib/academic/faculty-scope";
import { createNotification } from "@/lib/notifications/create";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createCourseOutcome(
  subjectId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  try {
    await assertCanActOnSubject(user, subjectId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this subject.",
    };
  }

  const parsed = CourseOutcomeFormSchema.safeParse({
    subjectId,
    code: formData.get("code"),
    description: formData.get("description"),
    bloomLevel: formData.get("bloomLevel") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const co = await prisma.courseOutcome.create({
      data: {
        subjectId,
        code: parsed.data.code,
        description: parsed.data.description,
        bloomLevel: parsed.data.bloomLevel || null,
        createdByUserId: user.id,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "COURSE_OUTCOME_CREATE",
      module: "obe",
      entityType: "CourseOutcome",
      entityId: co.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A CO with that code already exists at this version for this subject."
          : "Could not create the course outcome.",
    };
  }

  revalidatePath(`/academic/subjects/${subjectId}`);
  return { status: "success" };
}

async function transitionCourseOutcome(
  coId: string,
  action: "submit" | "approve" | "reject",
) {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  await assertCanActOnCourseOutcome(user, coId);

  // A Faculty member holds OBE_CO_MANAGE and is scoped to their own assigned
  // subjects -- enough to create/submit a CO, but approving/rejecting one
  // must come from someone other than its own author (PLAN.md's "Teacher
  // Creates CO -> HOD/OBE reviewer Approves CO"), not the same Faculty
  // self-grading their own outcome.
  if ((action === "approve" || action === "reject") && !isAdminTier(user)) {
    throw new Error("Only an institutional reviewer can approve or reject a course outcome.");
  }

  const nextStatus: "SUBMITTED" | "APPROVED" | "REJECTED" =
    action === "submit" ? "SUBMITTED" : action === "approve" ? "APPROVED" : "REJECTED";

  const co = await prisma.courseOutcome.update({
    where: { id: coId },
    data:
      action === "approve"
        ? { status: nextStatus, approvedByUserId: user.id, approvedAt: new Date() }
        : { status: nextStatus },
  });

  await recordAuditLog({
    userId: user.id,
    action: `CO_${nextStatus}`,
    module: "obe",
    entityType: "CourseOutcome",
    entityId: co.id,
  });

  if (action !== "submit" && co.createdByUserId !== user.id) {
    await createNotification({
      userId: co.createdByUserId,
      type: `CO_${nextStatus}`,
      title: `Course outcome ${co.code} was ${nextStatus.toLowerCase()}`,
      linkPath: `/academic/subjects/${co.subjectId}`,
    });
  }

  revalidatePath(`/academic/subjects/${co.subjectId}`);
}

export async function submitCourseOutcome(id: string) {
  await transitionCourseOutcome(id, "submit");
}
export async function approveCourseOutcome(id: string) {
  await transitionCourseOutcome(id, "approve");
}
export async function rejectCourseOutcome(id: string) {
  await transitionCourseOutcome(id, "reject");
}

/** PLAN.md 9.2 "Duplicate into a new draft/version" -- only from an approved CO. */
export async function createNewCourseOutcomeVersion(previousId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  await assertCanActOnCourseOutcome(user, previousId);

  const previous = await prisma.courseOutcome.findUniqueOrThrow({ where: { id: previousId } });
  if (previous.status !== "APPROVED") {
    throw new Error("Only an approved course outcome can be versioned.");
  }

  const next = await prisma.courseOutcome.create({
    data: {
      subjectId: previous.subjectId,
      code: previous.code,
      description: previous.description,
      bloomLevel: previous.bloomLevel,
      version: previous.version + 1,
      previousVersionId: previous.id,
      createdByUserId: user.id,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "CO_NEW_VERSION",
    module: "obe",
    entityType: "CourseOutcome",
    entityId: next.id,
    changeSummary: { previousVersionId: previous.id },
  });

  revalidatePath(`/academic/subjects/${previous.subjectId}`);
}

/** Upserts one CO x PO/PSO mapping cell. Strength 0 deletes the mapping row. */
export async function setCoPoMapping(
  subjectId: string,
  courseOutcomeId: string,
  programmeOutcomeId: string,
  rawStrength: number,
) {
  const user = await requirePermission(PERMISSIONS.OBE_MAPPING_MANAGE);
  const { strength } = MappingCellSchema.parse({ outcomeId: programmeOutcomeId, strength: rawStrength });

  if (strength === 0) {
    await prisma.cOPOMap.deleteMany({ where: { courseOutcomeId, programmeOutcomeId } });
  } else {
    await prisma.cOPOMap.upsert({
      where: { courseOutcomeId_programmeOutcomeId: { courseOutcomeId, programmeOutcomeId } },
      update: { strength },
      create: { courseOutcomeId, programmeOutcomeId, strength },
    });
  }

  await recordAuditLog({
    userId: user.id,
    action: "CO_PO_MAP_SET",
    module: "obe",
    entityType: "COPOMap",
    entityId: `${courseOutcomeId}:${programmeOutcomeId}`,
    changeSummary: { strength },
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
}

export async function setCoPsoMapping(
  subjectId: string,
  courseOutcomeId: string,
  programmeSpecificOutcomeId: string,
  rawStrength: number,
) {
  const user = await requirePermission(PERMISSIONS.OBE_MAPPING_MANAGE);
  const { strength } = MappingCellSchema.parse({
    outcomeId: programmeSpecificOutcomeId,
    strength: rawStrength,
  });

  if (strength === 0) {
    await prisma.cOPSOMap.deleteMany({ where: { courseOutcomeId, programmeSpecificOutcomeId } });
  } else {
    await prisma.cOPSOMap.upsert({
      where: {
        courseOutcomeId_programmeSpecificOutcomeId: { courseOutcomeId, programmeSpecificOutcomeId },
      },
      update: { strength },
      create: { courseOutcomeId, programmeSpecificOutcomeId, strength },
    });
  }

  await recordAuditLog({
    userId: user.id,
    action: "CO_PSO_MAP_SET",
    module: "obe",
    entityType: "COPSOMap",
    entityId: `${courseOutcomeId}:${programmeSpecificOutcomeId}`,
    changeSummary: { strength },
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
}
