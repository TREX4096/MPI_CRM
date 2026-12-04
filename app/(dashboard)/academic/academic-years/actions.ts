"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { AcademicYearFormSchema, AcademicSessionFormSchema } from "@/lib/validations/academic-year";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createAcademicYear(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SESSIONS_MANAGE);

  const parsed = AcademicYearFormSchema.safeParse({
    label: formData.get("label"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const institution = await getCurrentInstitution();
  if (!institution) {
    return { status: "error", fieldErrors: {}, formError: NO_INSTITUTION_ERROR };
  }

  try {
    const year = await prisma.academicYear.create({
      data: {
        institutionId: institution.id,
        label: parsed.data.label,
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
        status: parsed.data.status,
      },
    });
    await recordAuditLog({
      userId: user.id,
      institutionId: institution.id,
      action: "ACADEMIC_YEAR_CREATE",
      module: "academic",
      entityType: "AcademicYear",
      entityId: year.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "An academic year with that label already exists."
          : "Could not create the academic year.",
    };
  }

  revalidatePath("/academic/academic-years");
  return { status: "success" };
}

export async function createAcademicSession(
  academicYearId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SESSIONS_MANAGE);

  const parsed = AcademicSessionFormSchema.safeParse({
    name: formData.get("name"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    admissionYear: formData.get("admissionYear"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const session = await prisma.academicSession.create({
      data: {
        academicYearId,
        name: parsed.data.name,
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
        admissionYear: parsed.data.admissionYear ? Number(parsed.data.admissionYear) : null,
        status: parsed.data.status,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "ACADEMIC_SESSION_CREATE",
      module: "academic",
      entityType: "AcademicSession",
      entityId: session.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A session with that name already exists in this academic year."
          : "Could not create the session.",
    };
  }

  revalidatePath(`/academic/academic-years/${academicYearId}`);
  return { status: "success" };
}
