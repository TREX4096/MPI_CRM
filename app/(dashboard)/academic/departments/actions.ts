"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { DepartmentFormSchema } from "@/lib/validations/department";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";

export type DepartmentFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createDepartment(
  _prevState: DepartmentFormState,
  formData: FormData,
): Promise<DepartmentFormState> {
  const user = await requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE);

  const parsed = DepartmentFormSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const institution = await getCurrentInstitution();
  if (!institution) {
    return { status: "error", fieldErrors: {}, formError: NO_INSTITUTION_ERROR };
  }

  try {
    const department = await prisma.department.create({
      data: { institutionId: institution.id, code: parsed.data.code, name: parsed.data.name },
    });
    await recordAuditLog({
      userId: user.id,
      institutionId: institution.id,
      action: "DEPARTMENT_CREATE",
      module: "academic",
      entityType: "Department",
      entityId: department.id,
      changeSummary: parsed.data,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A department with that code already exists."
          : "Could not create the department.",
    };
  }

  revalidatePath("/academic/departments");
  return { status: "success" };
}

export async function toggleDepartmentActive(departmentId: string, isActive: boolean) {
  const user = await requirePermission(PERMISSIONS.DEPARTMENTS_MANAGE);

  const department = await prisma.department.update({
    where: { id: departmentId },
    data: { isActive },
  });

  await recordAuditLog({
    userId: user.id,
    action: isActive ? "DEPARTMENT_ACTIVATE" : "DEPARTMENT_DEACTIVATE",
    module: "academic",
    entityType: "Department",
    entityId: department.id,
  });

  revalidatePath("/academic/departments");
}
