"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { assertCanActOnSubject } from "@/lib/academic/faculty-scope";
import { CreateLessonPlanSchema } from "@/lib/validations/lesson-plan";
import type { SimpleFormState } from "./outcomes-actions";

export async function createLessonPlan(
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

  const parsed = CreateLessonPlanSchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const faculty = await prisma.faculty.findUnique({ where: { userId: user.id } });
  if (!faculty) {
    return {
      status: "error",
      fieldErrors: {},
      formError: "No faculty record is linked to your account.",
    };
  }

  const plan = await prisma.lessonPlan.create({
    data: {
      subjectId,
      facultyId: faculty.id,
      title: parsed.data.title,
      content: parsed.data.content || null,
    },
  });

  await recordAuditLog({
    userId: user.id,
    action: "LESSON_PLAN_CREATE",
    module: "academic",
    entityType: "LessonPlan",
    entityId: plan.id,
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
  return { status: "success" };
}

export async function deleteLessonPlan(subjectId: string, lessonPlanId: string) {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);
  await assertCanActOnSubject(user, subjectId);

  await prisma.lessonPlan.delete({ where: { id: lessonPlanId } });

  await recordAuditLog({
    userId: user.id,
    action: "LESSON_PLAN_DELETE",
    module: "academic",
    entityType: "LessonPlan",
    entityId: lessonPlanId,
  });

  revalidatePath(`/academic/subjects/${subjectId}`);
}
