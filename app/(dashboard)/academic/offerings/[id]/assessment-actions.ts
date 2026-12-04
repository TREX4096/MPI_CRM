"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { AssessmentCategoryFormSchema, AssessmentFormSchema } from "@/lib/validations/assessment";
import { assertCanActOnOffering } from "@/lib/academic/faculty-scope";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createAssessmentCategory(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ASSESSMENT_CREATE);

  const parsed = AssessmentCategoryFormSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const category = await prisma.assessmentCategory.create({ data: parsed.data });
    await recordAuditLog({
      userId: user.id,
      action: "ASSESSMENT_CATEGORY_CREATE",
      module: "assessment",
      entityType: "AssessmentCategory",
      entityId: category.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A category with that code already exists."
          : "Could not create the category.",
    };
  }

  revalidatePath("/", "layout");
  return { status: "success" };
}

export async function createAssessment(
  offeringId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ASSESSMENT_CREATE);
  try {
    await assertCanActOnOffering(user, offeringId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this offering.",
    };
  }

  const parsed = AssessmentFormSchema.safeParse({
    categoryId: formData.get("categoryId"),
    name: formData.get("name"),
    maxMarks: formData.get("maxMarks"),
    passingMarks: formData.get("passingMarks"),
    weightagePercent: formData.get("weightagePercent"),
    assessmentDate: formData.get("assessmentDate"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;

  const assessment = await prisma.assessment.create({
    data: {
      subjectOfferingId: offeringId,
      categoryId: data.categoryId,
      name: data.name,
      maxMarks: data.maxMarks,
      passingMarks: data.passingMarks || null,
      weightagePercent: data.weightagePercent || null,
      assessmentDate: data.assessmentDate ? new Date(data.assessmentDate) : null,
      createdByUserId: user.id,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "ASSESSMENT_CREATE",
    module: "assessment",
    entityType: "Assessment",
    entityId: assessment.id,
  });

  revalidatePath(`/academic/offerings/${offeringId}`);
  return { status: "success" };
}
