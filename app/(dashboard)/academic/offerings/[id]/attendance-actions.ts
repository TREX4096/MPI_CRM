"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  AttendanceStatusFormSchema,
  CreateAttendanceSessionSchema,
} from "@/lib/validations/attendance";
import { assertCanActOnOffering } from "@/lib/academic/faculty-scope";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function createAttendanceStatus(
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ATTENDANCE_MARK);

  const parsed = AttendanceStatusFormSchema.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    countsAsPresent: formData.get("countsAsPresent") === "on",
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const record = await prisma.attendanceStatus.create({ data: parsed.data });
    await recordAuditLog({
      userId: user.id,
      action: "ATTENDANCE_STATUS_CREATE",
      module: "attendance",
      entityType: "AttendanceStatus",
      entityId: record.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "An attendance status with that code already exists."
          : "Could not create the attendance status.",
    };
  }

  revalidatePath("/", "layout");
  return { status: "success" };
}

export async function createAttendanceSession(
  offeringId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.ATTENDANCE_MARK);
  try {
    await assertCanActOnOffering(user, offeringId);
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError: error instanceof Error ? error.message : "Not authorized for this offering.",
    };
  }

  const parsed = CreateAttendanceSessionSchema.safeParse({
    sessionDate: formData.get("sessionDate"),
    periodLabel: formData.get("periodLabel"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const offering = await prisma.subjectOffering.findUniqueOrThrow({ where: { id: offeringId } });

  let session;
  try {
    session = await prisma.attendanceSession.create({
      data: {
        subjectOfferingId: offeringId,
        sectionId: offering.sectionId,
        sessionDate: new Date(parsed.data.sessionDate),
        periodLabel: parsed.data.periodLabel || null,
      },
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "An attendance session already exists for that date and period."
          : "Could not create the attendance session.",
    };
  }

  await recordAuditLog({
    userId: user.id,
    action: "ATTENDANCE_SESSION_CREATE",
    module: "attendance",
    entityType: "AttendanceSession",
    entityId: session.id,
  });

  revalidatePath(`/academic/offerings/${offeringId}`);
  return { status: "success" };
}

/** Bulk-saves one attendance session's marks from a grid form. */
export async function saveAttendanceMarks(
  offeringId: string,
  attendanceSessionId: string,
  formData: FormData,
) {
  const user = await requirePermission(PERMISSIONS.ATTENDANCE_MARK);
  await assertCanActOnOffering(user, offeringId);

  const entries: { studentId: string; statusId: string }[] = [];
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("status_") && typeof value === "string" && value) {
      entries.push({ studentId: key.slice("status_".length), statusId: value });
    }
  }

  for (const entry of entries) {
    await prisma.attendanceRecord.upsert({
      where: {
        attendanceSessionId_studentId: {
          attendanceSessionId,
          studentId: entry.studentId,
        },
      },
      update: { statusId: entry.statusId, markedByUserId: user.id },
      create: {
        attendanceSessionId,
        studentId: entry.studentId,
        statusId: entry.statusId,
        markedByUserId: user.id,
      },
    });
  }

  await recordAuditLog({
    userId: user.id,
    action: "ATTENDANCE_MARKS_SAVE",
    module: "attendance",
    entityType: "AttendanceSession",
    entityId: attendanceSessionId,
    changeSummary: { studentsMarked: entries.length },
  });

  revalidatePath(`/academic/offerings/${offeringId}`);
}
