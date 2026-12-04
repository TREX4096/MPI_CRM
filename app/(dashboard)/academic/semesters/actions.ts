"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { SemesterFormSchema, ClassSectionFormSchema } from "@/lib/validations/semester";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createSemester(
  programmeId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const parsed = SemesterFormSchema.safeParse({
    sessionId: formData.get("sessionId"),
    number: formData.get("number"),
    name: formData.get("name"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const semester = await prisma.semester.create({
      data: {
        programmeId,
        sessionId: parsed.data.sessionId,
        number: Number(parsed.data.number),
        name: parsed.data.name || null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "SEMESTER_CREATE",
      module: "academic",
      entityType: "Semester",
      entityId: semester.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "That semester number already exists for this programme and session."
          : "Could not create the semester.",
    };
  }

  revalidatePath(`/academic/programmes/${programmeId}`);
  return { status: "success" };
}

export async function createClassSection(
  semesterId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const parsed = ClassSectionFormSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const section = await prisma.classSection.create({
      data: { semesterId, name: parsed.data.name },
    });
    await recordAuditLog({
      userId: user.id,
      action: "CLASS_SECTION_CREATE",
      module: "academic",
      entityType: "ClassSection",
      entityId: section.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A section with that name already exists in this semester."
          : "Could not create the section.",
    };
  }

  revalidatePath(`/academic/semesters/${semesterId}`);
  return { status: "success" };
}
