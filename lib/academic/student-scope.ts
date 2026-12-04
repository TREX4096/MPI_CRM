import "server-only";
import { prisma } from "@/lib/prisma/client";
import type { CurrentUser } from "@/lib/auth/dal";

/**
 * Students view only their own enrollment data (PLAN.md section 20) --
 * there's no "admin-tier bypass" here the way faculty-scope.ts has one,
 * since the Student Portal is never the admin's own view of the data.
 */
export async function getOwnStudent(user: CurrentUser) {
  return prisma.student.findUnique({ where: { userId: user.id } });
}

export async function assertStudentEnrolledInOffering(user: CurrentUser, subjectOfferingId: string) {
  const student = await getOwnStudent(user);
  if (!student) {
    throw new Error("No student record is linked to your account.");
  }
  const enrollment = await prisma.studentEnrollment.findFirst({
    where: { studentId: student.id, subjectOfferingId },
  });
  if (!enrollment) {
    throw new Error("You are not enrolled in this subject offering.");
  }
  return student;
}
