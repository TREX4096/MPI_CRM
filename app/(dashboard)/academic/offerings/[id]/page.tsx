import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssignFacultyDialog } from "@/components/academic/assign-faculty-dialog";
import { EnrollStudentDialog } from "@/components/academic/enroll-student-dialog";
import { CreateAttendanceStatusDialog } from "@/components/academic/create-attendance-status-dialog";
import { CreateAttendanceSessionDialog } from "@/components/academic/create-attendance-session-dialog";
import { AttendanceGrid } from "@/components/academic/attendance-grid";
import { CreateAssessmentCategoryDialog } from "@/components/academic/create-assessment-category-dialog";
import { CreateAssessmentDialog } from "@/components/academic/create-assessment-dialog";
import { Badge } from "@/components/ui/badge";
import { BackButton } from "@/components/navigation/back-button";
import { saveAttendanceMarks } from "./attendance-actions";
import { assertCanActOnOffering } from "@/lib/academic/faculty-scope";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { RespondQueryForm } from "@/components/academic/respond-query-form";
import { respondToQuery } from "./query-actions";

export const metadata = { title: "Subject Offering | MPI ERP" };

export default async function OfferingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.FACULTY_ASSIGN,
    PERMISSIONS.STUDENTS_MANAGE,
    PERMISSIONS.ATTENDANCE_MARK,
    PERMISSIONS.ASSESSMENT_CREATE,
  ]);
  const canAssignFaculty = hasPermission(user, PERMISSIONS.FACULTY_ASSIGN);
  const canEnrollStudents = hasPermission(user, PERMISSIONS.STUDENTS_MANAGE);
  const canMarkAttendance = hasPermission(user, PERMISSIONS.ATTENDANCE_MARK);
  const canManageAssessments = hasPermission(user, PERMISSIONS.ASSESSMENT_CREATE);

  const { id } = await params;

  // Faculty (non-admin-tier) can only open offerings they're actually
  // assigned to -- PLAN.md Phase 6: "Faculty cannot access unassigned
  // subjects." See lib/academic/faculty-scope.ts.
  try {
    await assertCanActOnOffering(user, id);
  } catch {
    notFound();
  }

  const offering = await prisma.subjectOffering.findUnique({
    where: { id },
    include: {
      subject: { include: { programme: true } },
      session: true,
      section: true,
      facultyAssignments: { include: { faculty: true } },
      studentEnrollments: { include: { student: true } },
      attendanceSessions: {
        include: { records: true },
        orderBy: { sessionDate: "desc" },
      },
      assessments: {
        include: { category: true, _count: { select: { studentAssessments: true, questions: true } } },
        orderBy: { createdAt: "desc" },
      },
      studentQueries: { include: { student: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!offering) notFound();

  const [allFaculty, allStudents, attendanceStatuses, assessmentCategories] = await Promise.all([
    prisma.faculty.findMany({ where: { isActive: true }, orderBy: { fullName: "asc" } }),
    prisma.student.findMany({
      where: { isActive: true, programmeId: offering.subject.programmeId },
      orderBy: { fullName: "asc" },
    }),
    prisma.attendanceStatus.findMany({ orderBy: { name: "asc" } }),
    prisma.assessmentCategory.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  const assignedFacultyIds = new Set(offering.facultyAssignments.map((a) => a.facultyId));
  const enrolledStudentIds = new Set(offering.studentEnrollments.map((e) => e.studentId));
  const enrolledStudents = offering.studentEnrollments.map((e) => e.student);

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

      <Tabs defaultValue="roster">
        <TabsList>
          <TabsTrigger value="roster">Roster</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="assessments">Assessments</TabsTrigger>
          <TabsTrigger value="queries">Queries</TabsTrigger>
        </TabsList>

        <TabsContent value="roster" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Faculty</CardTitle>
              {canAssignFaculty ? (
                <AssignFacultyDialog
                  offeringId={offering.id}
                  faculty={allFaculty
                    .filter((f) => !assignedFacultyIds.has(f.id))
                    .map((f) => ({ id: f.id, fullName: f.fullName }))}
                />
              ) : null}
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
              {canEnrollStudents ? (
                <EnrollStudentDialog
                  offeringId={offering.id}
                  students={allStudents
                    .filter((s) => !enrolledStudentIds.has(s.id))
                    .map((s) => ({
                      id: s.id,
                      fullName: s.fullName,
                      admissionNumber: s.admissionNumber,
                    }))}
                />
              ) : null}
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
        </TabsContent>

        <TabsContent value="attendance" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Attendance</h2>
            <div className="flex gap-2">
              {offering.attendanceSessions.length > 0 ? (
                <DownloadReportLink href={`/api/reports/attendance/${offering.id}`} />
              ) : null}
              {canMarkAttendance ? (
                <>
                  <CreateAttendanceStatusDialog />
                  {attendanceStatuses.length > 0 ? (
                    <CreateAttendanceSessionDialog offeringId={offering.id} />
                  ) : null}
                </>
              ) : null}
            </div>
          </div>

          {attendanceStatuses.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No attendance statuses configured yet. Add at least Present and Absent first.
            </p>
          ) : enrolledStudents.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Enroll students on the Roster tab before taking attendance.
            </p>
          ) : offering.attendanceSessions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No attendance sessions yet.
            </p>
          ) : (
            offering.attendanceSessions.map((session) => {
              const existingMarks: Record<string, string> = {};
              for (const record of session.records) {
                existingMarks[record.studentId] = record.statusId;
              }
              return (
                <Card key={session.id}>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {session.sessionDate.toLocaleDateString()}
                      {session.periodLabel ? ` · ${session.periodLabel}` : ""}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {canMarkAttendance ? (
                      <AttendanceGrid
                        students={enrolledStudents.map((s) => ({
                          id: s.id,
                          fullName: s.fullName,
                          admissionNumber: s.admissionNumber,
                        }))}
                        statuses={attendanceStatuses.map((s) => ({ id: s.id, name: s.name }))}
                        existingMarks={existingMarks}
                        onSave={async (formData) => {
                          "use server";
                          await saveAttendanceMarks(offering.id, session.id, formData);
                        }}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {session.records.length} of {enrolledStudents.length} students marked.
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="assessments" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Assessments</h2>
            {canManageAssessments ? (
              <div className="flex gap-2">
                <CreateAssessmentCategoryDialog />
                <CreateAssessmentDialog
                  offeringId={offering.id}
                  categories={assessmentCategories.map((c) => ({ id: c.id, name: c.name }))}
                />
              </div>
            ) : null}
          </div>

          {offering.assessments.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No assessments yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {offering.assessments.map((assessment) => (
                <li key={assessment.id} className="rounded-md border p-3">
                  <Link
                    href={`/academic/assessments/${assessment.id}`}
                    className="flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-medium">{assessment.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {assessment.category.name} · Max {assessment.maxMarks.toString()} ·{" "}
                        {assessment._count.questions} question
                        {assessment._count.questions === 1 ? "" : "s"} ·{" "}
                        {assessment._count.studentAssessments} student
                        {assessment._count.studentAssessments === 1 ? "" : "s"} assessed
                      </p>
                    </div>
                    <Badge variant="secondary">{assessment.status}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="queries" className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Student Questions</h2>
          {offering.studentQueries.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No questions yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {offering.studentQueries.map((query) => (
                <li key={query.id} className="rounded-md border p-3">
                  <p className="text-sm font-medium">{query.student.fullName}</p>
                  <p className="text-sm text-muted-foreground">{query.message}</p>
                  {query.response ? (
                    <p className="mt-1 text-sm">Answered: {query.response}</p>
                  ) : (
                    <div className="mt-2">
                      <RespondQueryForm
                        onRespond={async (formData) => {
                          "use server";
                          await respondToQuery(offering.id, query.id, formData);
                        }}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
