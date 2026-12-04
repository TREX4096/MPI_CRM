"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { StudentFormSchema } from "@/lib/validations/student";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createStudent(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const parsed = StudentFormSchema.safeParse({
    programmeId: formData.get("programmeId"),
    admissionNumber: formData.get("admissionNumber"),
    rollNumber: formData.get("rollNumber"),
    admissionYear: formData.get("admissionYear"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const institution = await getCurrentInstitution();
  if (!institution) {
    return { status: "error", fieldErrors: {}, formError: NO_INSTITUTION_ERROR };
  }

  const data = parsed.data;

  try {
    const student = await prisma.student.create({
      data: {
        institutionId: institution.id,
        programmeId: data.programmeId,
        admissionNumber: data.admissionNumber,
        rollNumber: data.rollNumber || null,
        admissionYear: data.admissionYear ? Number(data.admissionYear) : null,
        fullName: data.fullName,
        email: data.email || null,
        phone: data.phone || null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      institutionId: institution.id,
      action: "STUDENT_CREATE",
      module: "academic",
      entityType: "Student",
      entityId: student.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A student with that admission number already exists."
          : "Could not create the student record.",
    };
  }

  revalidatePath("/academic/students");
  return { status: "success" };
}

export async function toggleStudentActive(studentId: string, isActive: boolean) {
  const user = await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const student = await prisma.student.update({ where: { id: studentId }, data: { isActive } });

  await recordAuditLog({
    userId: user.id,
    action: isActive ? "STUDENT_ACTIVATE" : "STUDENT_DEACTIVATE",
    module: "academic",
    entityType: "Student",
    entityId: student.id,
  });

  revalidatePath("/academic/students");
}
