"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { OfferingFormSchema } from "@/lib/validations/offering";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createSubjectOffering(
  subjectId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const parsed = OfferingFormSchema.safeParse({
    sessionId: formData.get("sessionId"),
    sectionId: formData.get("sectionId"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const offering = await prisma.subjectOffering.create({
      data: {
        subjectId,
        sessionId: parsed.data.sessionId,
        sectionId: parsed.data.sectionId || null,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "SUBJECT_OFFERING_CREATE",
      module: "academic",
      entityType: "SubjectOffering",
      entityId: offering.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "This subject already has an offering for that session and section."
          : "Could not create the offering.",
    };
  }

  revalidatePath(`/academic/subjects/${subjectId}`);
  return { status: "success" };
}
