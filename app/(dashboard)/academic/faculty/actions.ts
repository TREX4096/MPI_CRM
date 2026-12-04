"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { FacultyFormSchema } from "@/lib/validations/faculty";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createFaculty(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.FACULTY_MANAGE);

  const parsed = FacultyFormSchema.safeParse({
    employeeCode: formData.get("employeeCode"),
    designation: formData.get("designation"),
    departmentId: formData.get("departmentId"),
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
    const faculty = await prisma.faculty.create({
      data: {
        institutionId: institution.id,
        departmentId: data.departmentId || null,
        employeeCode: data.employeeCode,
        designation: data.designation || null,
        fullName: data.fullName,
        email: data.email || null,
        phone: data.phone || null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      institutionId: institution.id,
      action: "FACULTY_CREATE",
      module: "academic",
      entityType: "Faculty",
      entityId: faculty.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A faculty member with that employee code already exists."
          : "Could not create the faculty record.",
    };
  }

  revalidatePath("/academic/faculty");
  return { status: "success" };
}

export async function toggleFacultyActive(facultyId: string, isActive: boolean) {
  const user = await requirePermission(PERMISSIONS.FACULTY_MANAGE);

  const faculty = await prisma.faculty.update({ where: { id: facultyId }, data: { isActive } });

  await recordAuditLog({
    userId: user.id,
    action: isActive ? "FACULTY_ACTIVATE" : "FACULTY_DEACTIVATE",
    module: "academic",
    entityType: "Faculty",
    entityId: faculty.id,
  });

  revalidatePath("/academic/faculty");
}
