"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { CreateTimetableEntrySchema } from "@/lib/validations/timetable";
import type { SimpleFormState } from "../../subjects/[id]/outcomes-actions";

export async function createTimetableEntry(
  semesterId: string,
  sectionId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const parsed = CreateTimetableEntrySchema.safeParse({
    sectionId,
    subjectId: formData.get("subjectId"),
    dayOfWeek: formData.get("dayOfWeek"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const entry = await prisma.timetableEntry.create({ data: parsed.data });
    await recordAuditLog({
      userId: user.id,
      action: "TIMETABLE_ENTRY_CREATE",
      module: "academic",
      entityType: "TimetableEntry",
      entityId: entry.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "This section already has an entry at that day and start time."
          : "Could not save the timetable entry.",
    };
  }

  revalidatePath(`/academic/semesters/${semesterId}`);
  return { status: "success" };
}

export async function deleteTimetableEntry(semesterId: string, entryId: string) {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  await prisma.timetableEntry.delete({ where: { id: entryId } });

  await recordAuditLog({
    userId: user.id,
    action: "TIMETABLE_ENTRY_DELETE",
    module: "academic",
    entityType: "TimetableEntry",
    entityId: entryId,
  });

  revalidatePath(`/academic/semesters/${semesterId}`);
}
