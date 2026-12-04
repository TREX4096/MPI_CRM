import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AssignFacultyDialog } from "@/components/academic/assign-faculty-dialog";
import { EnrollStudentDialog } from "@/components/academic/enroll-student-dialog";
import { BackButton } from "@/components/navigation/back-button";

export const metadata = { title: "Subject Offering | MPI ERP" };

export default async function OfferingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);
  const { id } = await params;

  const offering = await prisma.subjectOffering.findUnique({
    where: { id },
    include: {
      subject: { include: { programme: true } },
      session: true,
      section: true,
      facultyAssignments: { include: { faculty: true } },
      studentEnrollments: { include: { student: true } },
    },
  });
  if (!offering) notFound();

  const [allFaculty, allStudents] = await Promise.all([
    prisma.faculty.findMany({ where: { isActive: true }, orderBy: { fullName: "asc" } }),
    prisma.student.findMany({
      where: { isActive: true, programmeId: offering.subject.programmeId },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const assignedFacultyIds = new Set(offering.facultyAssignments.map((a) => a.facultyId));
  const enrolledStudentIds = new Set(offering.studentEnrollments.map((e) => e.studentId));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton fallbackHref={`/academic/subjects/${offering.subjectId}`} />
        <h1 className="mt-1 text-2xl font-semibold">{offering.subject.name}</h1>
        <p className="text-sm text-muted-foreground">
          <Link href={`/academic/subjects/${offering.subjectId}`} className="hover:underline">
            {offering.subject.code}
          </Link>{" "}
          · {offering.session.name}
          {offering.section ? ` · Section ${offering.section.name}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Faculty</CardTitle>
            <AssignFacultyDialog
              offeringId={offering.id}
              faculty={allFaculty
                .filter((f) => !assignedFacultyIds.has(f.id))
                .map((f) => ({ id: f.id, fullName: f.fullName }))}
            />
          </CardHeader>
          <CardContent>
            {offering.facultyAssignments.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No faculty assigned yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {offering.facultyAssignments.map((assignment) => (
                  <li key={assignment.id} className="flex items-center justify-between text-sm">
                    <span>{assignment.faculty.fullName}</span>
                    <span className="text-xs text-muted-foreground">{assignment.role}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Enrolled students</CardTitle>
            <EnrollStudentDialog
              offeringId={offering.id}
              students={allStudents
                .filter((s) => !enrolledStudentIds.has(s.id))
                .map((s) => ({ id: s.id, fullName: s.fullName, admissionNumber: s.admissionNumber }))}
            />
          </CardHeader>
          <CardContent>
            {offering.studentEnrollments.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No students enrolled yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {offering.studentEnrollments.map((enrollment) => (
                  <li key={enrollment.id} className="flex items-center justify-between text-sm">
                    <span>{enrollment.student.fullName}</span>
                    <span className="text-xs text-muted-foreground">
                      {enrollment.student.admissionNumber}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
