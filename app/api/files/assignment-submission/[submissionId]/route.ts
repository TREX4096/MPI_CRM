import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { isAdminTier } from "@/lib/academic/faculty-scope";
import { getOwnStudent } from "@/lib/academic/student-scope";
import { getSignedFileUrl } from "@/lib/storage/files";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ submissionId: string }> },
) {
  const user = await requireUser();
  const { submissionId } = await params;

  const submission = await prisma.assignmentSubmission.findUnique({
    where: { id: submissionId },
    include: {
      file: true,
      assignment: { include: { assessment: true } },
    },
  });
  if (!submission || !submission.file) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const allowed = await isAllowed(user, submission);
  if (!allowed) {
    return NextResponse.json({ error: "Not authorized for this file." }, { status: 403 });
  }

  const url = await getSignedFileUrl(submission.file);
  return NextResponse.redirect(url);
}

type Submission = Awaited<ReturnType<typeof prisma.assignmentSubmission.findUnique>> & {
  assignment: { assessment: { subjectOfferingId: string } | null };
};

async function isAllowed(
  user: Awaited<ReturnType<typeof requireUser>>,
  submission: Submission,
) {
  if (isAdminTier(user)) return true;

  const student = await getOwnStudent(user);
  if (student && submission?.studentId === student.id) return true;

  const subjectOfferingId = submission.assignment.assessment?.subjectOfferingId;
  if (!subjectOfferingId) return false;

  const faculty = await prisma.faculty.findUnique({ where: { userId: user.id } });
  if (!faculty) return false;
  const assignment = await prisma.facultyAssignment.findFirst({
    where: { facultyId: faculty.id, subjectOfferingId },
  });
  return Boolean(assignment);
}
