"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { ProgrammeFormSchema } from "@/lib/validations/programme";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createProgramme(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE);

  const parsed = ProgrammeFormSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    programmeType: formData.get("programmeType"),
    departmentId: formData.get("departmentId"),
    award: formData.get("award"),
    durationYears: formData.get("durationYears"),
    semesterCount: formData.get("semesterCount"),
    regulations: formData.get("regulations"),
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
    const programme = await prisma.programme.create({
      data: {
        institutionId: institution.id,
        departmentId: data.departmentId || null,
        code: data.code,
        name: data.name,
        programmeType: data.programmeType,
        award: data.award || null,
        durationYears: data.durationYears ? Number(data.durationYears) : null,
        semesterCount: data.semesterCount ? Number(data.semesterCount) : null,
        regulations: data.regulations || null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      institutionId: institution.id,
      action: "PROGRAMME_CREATE",
      module: "academic",
      entityType: "Programme",
      entityId: programme.id,
      changeSummary: data,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "A programme with that code already exists."
          : "Could not create the programme.",
    };
  }

  revalidatePath("/academic/programmes");
  return { status: "success" };
}

export async function toggleProgrammeActive(programmeId: string, isActive: boolean) {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE);

  const programme = await prisma.programme.update({
    where: { id: programmeId },
    data: { isActive },
  });

  await recordAuditLog({
    userId: user.id,
    action: isActive ? "PROGRAMME_ACTIVATE" : "PROGRAMME_DEACTIVATE",
    module: "academic",
    entityType: "Programme",
    entityId: programme.id,
  });

  revalidatePath("/academic/programmes");
}
