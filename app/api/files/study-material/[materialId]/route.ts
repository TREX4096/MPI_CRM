import { NextResponse } from "next/server";
import { requireUser, hasPermission, type CurrentUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { isAdminTier, getAssignedSubjectIds } from "@/lib/academic/faculty-scope";
import { getOwnStudent } from "@/lib/academic/student-scope";
import { getSignedFileUrl } from "@/lib/storage/files";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ materialId: string }> },
) {
  const user = await requireUser();
  const { materialId } = await params;

  const material = await prisma.studyMaterial.findUnique({
    where: { id: materialId },
    include: { file: true },
  });
  if (!material || !material.file) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const allowed = await isAllowed(user, material.subjectId);
  if (!allowed) {
    return NextResponse.json({ error: "Not authorized for this file." }, { status: 403 });
  }

  const url = await getSignedFileUrl(material.file);
  return NextResponse.redirect(url);
}

async function isAllowed(user: CurrentUser, subjectId: string) {
  if (isAdminTier(user) || hasPermission(user, PERMISSIONS.OBE_CO_MANAGE)) {
    const assignedIds = await getAssignedSubjectIds(user);
    if (assignedIds === null || assignedIds.includes(subjectId)) return true;
  }

  const student = await getOwnStudent(user);
  if (!student) return false;
  const enrolledInSubject = await prisma.studentEnrollment.findFirst({
    where: { studentId: student.id, subjectOffering: { subjectId } },
  });
  return Boolean(enrolledInSubject);
}
