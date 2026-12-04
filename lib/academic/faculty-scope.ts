import "server-only";
import { prisma } from "@/lib/prisma/client";
import { hasPermission, type CurrentUser } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";

/**
 * Faculty share permission codes (ATTENDANCE_MARK, ASSESSMENT_CREATE,
 * MARKS_ENTER, OBE_CO_MANAGE) with no built-in scoping -- holding the code
 * says nothing about *which* subject. PLAN.md Phase 6's acceptance
 * criterion "Faculty cannot access unassigned subjects" is a real
 * authorization boundary, not just hidden nav items, so it belongs here
 * at the point of every mutation, not only in which pages are linked to.
 *
 * Someone holding one of these admin-tier codes manages subjects/outcomes
 * institution-wide and is exempt from the per-assignment check; a plain
 * Faculty role holds none of them.
 */
export function isAdminTier(user: CurrentUser): boolean {
  return (
    hasPermission(user, PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE) ||
    hasPermission(user, PERMISSIONS.OBE_PO_MANAGE)
  );
}

async function getOwnFaculty(user: CurrentUser) {
  return prisma.faculty.findUnique({ where: { userId: user.id } });
}

/** Subject ids this Faculty is assigned to via at least one offering -- for filtering list pages. */
export async function getAssignedSubjectIds(user: CurrentUser): Promise<string[] | null> {
  if (isAdminTier(user)) return null; // null = no restriction

  const faculty = await getOwnFaculty(user);
  if (!faculty) return [];

  const assignments = await prisma.facultyAssignment.findMany({
    where: { facultyId: faculty.id },
    select: { subjectOffering: { select: { subjectId: true } } },
  });
  return [...new Set(assignments.map((a) => a.subjectOffering.subjectId))];
}

export async function assertCanActOnOffering(user: CurrentUser, subjectOfferingId: string) {
  if (isAdminTier(user)) return;

  const faculty = await getOwnFaculty(user);
  if (!faculty) {
    throw new Error("No faculty record is linked to your account.");
  }
  const assignment = await prisma.facultyAssignment.findFirst({
    where: { facultyId: faculty.id, subjectOfferingId },
  });
  if (!assignment) {
    throw new Error("You are not assigned to this subject offering.");
  }
}

export async function assertCanActOnSubject(user: CurrentUser, subjectId: string) {
  if (isAdminTier(user)) return;

  const faculty = await getOwnFaculty(user);
  if (!faculty) {
    throw new Error("No faculty record is linked to your account.");
  }
  const assignment = await prisma.facultyAssignment.findFirst({
    where: { facultyId: faculty.id, subjectOffering: { subjectId } },
  });
  if (!assignment) {
    throw new Error("You are not assigned to this subject.");
  }
}

export async function assertCanActOnAssessment(user: CurrentUser, assessmentId: string) {
  if (isAdminTier(user)) return;
  const assessment = await prisma.assessment.findUniqueOrThrow({
    where: { id: assessmentId },
    select: { subjectOfferingId: true },
  });
  await assertCanActOnOffering(user, assessment.subjectOfferingId);
}

export async function assertCanActOnCourseOutcome(user: CurrentUser, courseOutcomeId: string) {
  if (isAdminTier(user)) return;
  const co = await prisma.courseOutcome.findUniqueOrThrow({
    where: { id: courseOutcomeId },
    select: { subjectId: true },
  });
  await assertCanActOnSubject(user, co.subjectId);
}

export async function assertCanActOnQuestion(user: CurrentUser, questionId: string) {
  if (isAdminTier(user)) return;
  const question = await prisma.question.findUniqueOrThrow({
    where: { id: questionId },
    select: { subjectId: true },
  });
  await assertCanActOnSubject(user, question.subjectId);
}
