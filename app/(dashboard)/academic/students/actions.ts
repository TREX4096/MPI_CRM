"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { StudentFormSchema } from "@/lib/validations/student";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";
import { createLinkedLogin } from "@/lib/academic/create-login";
import { ROLE_CODES } from "@/lib/permissions/constants";
import * as z from "zod";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export type CreateStudentLoginState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success"; email: string; temporaryPassword: string };

const CreateStudentLoginSchema = z.object({ email: z.email("Enter a valid email.") });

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

export async function createStudentLogin(
  studentId: string,
  _prevState: CreateStudentLoginState,
  formData: FormData,
): Promise<CreateStudentLoginState> {
  const actor = await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const parsed = CreateStudentLoginSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const student = await prisma.student.findUniqueOrThrow({ where: { id: studentId } });
  if (student.userId) {
    return { status: "error", fieldErrors: {}, formError: "This student already has a login." };
  }

  const role = await prisma.role.findUniqueOrThrow({ where: { code: ROLE_CODES.STUDENT } });

  const result = await createLinkedLogin({
    email: parsed.data.email,
    fullName: student.fullName,
    roleId: role.id,
    link: (profileId) =>
      prisma.student.update({ where: { id: studentId }, data: { userId: profileId } }),
  });

  if (!result.ok) {
    return { status: "error", fieldErrors: {}, formError: result.error };
  }

  await recordAuditLog({
    userId: actor.id,
    action: "STUDENT_LOGIN_CREATE",
    module: "academic",
    entityType: "Student",
    entityId: studentId,
    changeSummary: { email: result.email },
  });

  revalidatePath("/academic/students");
  return { status: "success", email: result.email, temporaryPassword: result.temporaryPassword };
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
