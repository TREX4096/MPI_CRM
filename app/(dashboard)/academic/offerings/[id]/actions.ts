"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { AssignFacultySchema, EnrollStudentSchema } from "@/lib/validations/offering";

export type SimpleFormState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success" };

export async function assignFacultyToOffering(
  offeringId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.FACULTY_ASSIGN);

  const parsed = AssignFacultySchema.safeParse({ facultyId: formData.get("facultyId") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const assignment = await prisma.facultyAssignment.create({
      data: { facultyId: parsed.data.facultyId, subjectOfferingId: offeringId },
    });
    await recordAuditLog({
      userId: user.id,
      action: "FACULTY_ASSIGNMENT_CREATE",
      module: "academic",
      entityType: "FacultyAssignment",
      entityId: assignment.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "That faculty member is already assigned to this offering."
          : "Could not assign faculty.",
    };
  }

  revalidatePath(`/academic/offerings/${offeringId}`);
  return { status: "success" };
}

export async function enrollStudentInOffering(
  offeringId: string,
  _prevState: SimpleFormState,
  formData: FormData,
): Promise<SimpleFormState> {
  const user = await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const parsed = EnrollStudentSchema.safeParse({ studentId: formData.get("studentId") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const offering = await prisma.subjectOffering.findUnique({
    where: { id: offeringId },
    include: { subject: true },
  });
  if (!offering) {
    return { status: "error", fieldErrors: {}, formError: "Offering not found." };
  }
  if (!offering.subject.semesterId) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        "This subject has no semester set yet. Set it on the Subjects page before enrolling students.",
    };
  }

  try {
    const enrollment = await prisma.studentEnrollment.create({
      data: {
        studentId: parsed.data.studentId,
        subjectOfferingId: offeringId,
        semesterId: offering.subject.semesterId,
        sectionId: offering.sectionId,
      },
    });
    await recordAuditLog({
      userId: user.id,
      action: "STUDENT_ENROLLMENT_CREATE",
      module: "academic",
      entityType: "StudentEnrollment",
      entityId: enrollment.id,
    });
  } catch (error) {
    return {
      status: "error",
      fieldErrors: {},
      formError:
        error instanceof Error && error.message.includes("Unique constraint")
          ? "That student is already enrolled in this offering."
          : "Could not enroll the student.",
    };
  }

  revalidatePath(`/academic/offerings/${offeringId}`);
  return { status: "success" };
}
