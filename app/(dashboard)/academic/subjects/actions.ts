"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { SubjectFormSchema, SubjectTypeFormSchema } from "@/lib/validations/subject";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createSubjectType(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const parsed = SubjectTypeFormSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const type = await prisma.subjectType.create({ data: parsed.data });
    await recordAuditLog({
      userId: user.id,
      action: "SUBJECT_TYPE_CREATE",
      module: "academic",
      entityType: "SubjectType",
      entityId: type.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A subject type with that code already exists."
          : "Could not create the subject type.",
    };
  }

  revalidatePath("/academic/subjects");
  return { status: "success" };
}

export async function createSubject(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const parsed = SubjectFormSchema.safeParse({
    programmeId: formData.get("programmeId"),
    semesterId: formData.get("semesterId"),
    departmentId: formData.get("departmentId"),
    subjectTypeId: formData.get("subjectTypeId"),
    code: formData.get("code"),
    name: formData.get("name"),
    credits: formData.get("credits"),
    lectureHours: formData.get("lectureHours"),
    tutorialHours: formData.get("tutorialHours"),
    practicalHours: formData.get("practicalHours"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;

  try {
    const subject = await prisma.subject.create({
      data: {
        programmeId: data.programmeId,
        semesterId: data.semesterId || null,
        departmentId: data.departmentId || null,
        subjectTypeId: data.subjectTypeId || null,
        code: data.code,
        name: data.name,
        credits: data.credits ? data.credits : null,
        lectureHours: data.lectureHours ? Number(data.lectureHours) : null,
        tutorialHours: data.tutorialHours ? Number(data.tutorialHours) : null,
        practicalHours: data.practicalHours ? Number(data.practicalHours) : null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "SUBJECT_CREATE",
      module: "academic",
      entityType: "Subject",
      entityId: subject.id,
      changeSummary: data,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A subject with that code already exists in this programme."
          : "Could not create the subject.",
    };
  }

  revalidatePath("/academic/subjects");
  return { status: "success" };
}

export async function toggleSubjectActive(subjectId: string, isActive: boolean) {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const subject = await prisma.subject.update({ where: { id: subjectId }, data: { isActive } });

  await recordAuditLog({
    userId: user.id,
    action: isActive ? "SUBJECT_ACTIVATE" : "SUBJECT_DEACTIVATE",
    module: "academic",
    entityType: "Subject",
    entityId: subject.id,
  });

  revalidatePath("/academic/subjects");
}
