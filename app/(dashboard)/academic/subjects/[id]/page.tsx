import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyPermission, hasPermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { PERMISSIONS } from "@/lib/permissions/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateOfferingDialog } from "@/components/academic/create-offering-dialog";
import { CreateCourseOutcomeDialog } from "@/components/academic/create-course-outcome-dialog";
import { OutcomeStatusActions } from "@/components/academic/outcome-status-actions";
import { NewCoVersionButton } from "@/components/academic/new-co-version-button";
import { MappingMatrix } from "@/components/academic/mapping-matrix";
import { CalculateCoAttainmentForm } from "@/components/academic/calculate-co-attainment-form";
import { RunActionButton } from "@/components/academic/run-action-button";
import { BackButton } from "@/components/navigation/back-button";
import {
  submitCourseOutcome,
  approveCourseOutcome,
  rejectCourseOutcome,
  createNewCourseOutcomeVersion,
  setCoPoMapping,
  setCoPsoMapping,
} from "./outcomes-actions";
import { calculateCoAttainment, approveCoAttainmentResult } from "./attainment-actions";
import { assertCanActOnSubject, isAdminTier } from "@/lib/academic/faculty-scope";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { CreateJustificationDialog } from "@/components/academic/create-justification-dialog";
import { CreateImprovementPlanDialog } from "@/components/academic/create-improvement-plan-dialog";
import { CreateImprovementActionDialog } from "@/components/academic/create-improvement-action-dialog";
import { CreateCompletionEvidenceDialog } from "@/components/academic/create-completion-evidence-dialog";
import {
  submitJustification,
  approveJustification,
  rejectJustification,
  submitImprovementPlan,
  approveImprovementPlan,
  rejectImprovementPlan,
  approveCompletionEvidence,
} from "./improvement-actions";
import { UploadStudyMaterialDialog } from "@/components/academic/upload-study-material-dialog";
import { deleteStudyMaterial } from "./materials-actions";
import { CreateLessonPlanDialog } from "@/components/academic/create-lesson-plan-dialog";
import { deleteLessonPlan } from "./lesson-plan-actions";

export const metadata = { title: "Subject | MPI ERP" };

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE,
    PERMISSIONS.OBE_CO_MANAGE,
    PERMISSIONS.OBE_MAPPING_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
  ]);
  const canManageSubject = hasPermission(user, PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);
  const canManageCOs = hasPermission(user, PERMISSIONS.OBE_CO_MANAGE);
  const canApproveCOs = isAdminTier(user);
  const canManageMapping = hasPermission(user, PERMISSIONS.OBE_MAPPING_MANAGE);
  const canCalculateAttainment = hasPermission(user, PERMISSIONS.OBE_ATTAINMENT_CALCULATE);
  const canApproveAttainment = hasPermission(user, PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  const { id } = await params;

  // See lib/academic/faculty-scope.ts -- Faculty can only open subjects
  // they're actually assigned to (PLAN.md Phase 6).
  try {
    await assertCanActOnSubject(user, id);
  } catch {
    notFound();
  }

  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      programme: true,
      semester: { include: { classSections: true } },
      subjectType: true,
      offerings: {
        include: {
          session: true,
          section: true,
          _count: { select: { facultyAssignments: true, studentEnrollments: true } },
        },
        orderBy: { session: { startDate: "desc" } },
      },
      courseOutcomes: {
        include: {
          nextVersion: { select: { id: true } },
          poMappings: true,
          psoMappings: true,
          coAttainmentResults: {
            include: { run: { include: { attainmentPolicyVersion: true } } },
            orderBy: { createdAt: "desc" },
            take: 5,
          },
          justifications: {
            include: {
              faculty: { select: { fullName: true } },
              hod: { select: { fullName: true } },
              improvementPlans: {
                include: {
                  actions: {
                    include: {
                      completionEvidence: { orderBy: { createdAt: "desc" } },
                    },
                    orderBy: { createdAt: "asc" },
                  },
                },
                orderBy: { createdAt: "asc" },
              },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: [{ code: "asc" }, { version: "desc" }],
      },
      studyMaterials: { orderBy: { createdAt: "desc" } },
      lessonPlans: { include: { faculty: { select: { fullName: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!subject) notFound();

  const sessions = await prisma.academicSession.findMany({ orderBy: { startDate: "desc" } });

  const latestFrameworkVersion = await prisma.outcomeFrameworkVersion.findFirst({
    where: { programmeId: subject.programmeId },
    include: { programmeOutcomes: true, programmeSpecificOutcomes: true },
    orderBy: { createdAt: "desc" },
  });

  const coCellValuesPo: Record<string, number> = {};
  const coCellValuesPso: Record<string, number> = {};
  for (const co of subject.courseOutcomes) {
    for (const mapping of co.poMappings) {
      coCellValuesPo[`${co.id}:${mapping.programmeOutcomeId}`] = mapping.strength;
    }
    for (const mapping of co.psoMappings) {
      coCellValuesPso[`${co.id}:${mapping.programmeSpecificOutcomeId}`] = mapping.strength;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <BackButton fallbackHref="/academic/subjects" />
          <h1 className="mt-1 text-2xl font-semibold">{subject.name}</h1>
          <p className="text-sm text-muted-foreground">
            {subject.code} ·{" "}
            <Link href={`/academic/programmes/${subject.programmeId}`} className="hover:underline">
              {subject.programme.name}
            </Link>
            {subject.semester ? ` · ${subject.semester.name ?? `Semester ${subject.semester.number}`}` : ""}
          </p>
        </div>
        <DownloadReportLink href={`/api/reports/course-file/${subject.id}`} label="Course File" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Type</p>
            <p className="font-medium">{subject.subjectType?.name ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Credits</p>
            <p className="font-medium">{subject.credits?.toString() ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Lecture / Tutorial / Practical</p>
            <p className="font-medium">
              {subject.lectureHours ?? 0} / {subject.tutorialHours ?? 0} /{" "}
              {subject.practicalHours ?? 0}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="offerings">
        <TabsList>
          <TabsTrigger value="offerings">Offerings</TabsTrigger>
          {canManageCOs || subject.courseOutcomes.length > 0 ? (
            <TabsTrigger value="outcomes">Course Outcomes</TabsTrigger>
          ) : null}
          {canManageMapping || subject.courseOutcomes.length > 0 ? (
            <TabsTrigger value="mapping">CO-PO / CO-PSO Mapping</TabsTrigger>
          ) : null}
          {canCalculateAttainment || subject.courseOutcomes.some((co) => co.coAttainmentResults.length > 0) ? (
            <TabsTrigger value="attainment">Attainment</TabsTrigger>
          ) : null}
          {subject.courseOutcomes.some((co) => co.coAttainmentResults.length > 0) ? (
            <TabsTrigger value="improvement">Improvement</TabsTrigger>
          ) : null}
          <TabsTrigger value="materials">Study Materials</TabsTrigger>
          <TabsTrigger value="lessonPlans">Lesson Plans</TabsTrigger>
        </TabsList>

        <TabsContent value="offerings" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Offerings</h2>
            {canManageSubject ? (
              <CreateOfferingDialog
                subjectId={subject.id}
                sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
                sections={(subject.semester?.classSections ?? []).map((s) => ({
                  id: s.id,
                  name: s.name,
                }))}
              />
            ) : null}
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            An offering is this subject actually run in one session (and optionally one
            section) — faculty are assigned and students are enrolled against a specific
            offering.
          </p>

          {subject.offerings.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No offerings yet. Add one for the session this subject is being taught in.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>Section</TableHead>
                  <TableHead>Faculty</TableHead>
                  <TableHead>Students enrolled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subject.offerings.map((offering) => (
                  <TableRow key={offering.id}>
                    <TableCell className="font-medium">
                      <Link href={`/academic/offerings/${offering.id}`} className="hover:underline">
                        {offering.session.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {offering.section?.name ?? "All"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {offering._count.facultyAssignments}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {offering._count.studentEnrollments}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="outcomes" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Course Outcomes</h2>
            <div className="flex items-center gap-2">
              {subject.courseOutcomes.some((co) => co.bloomLevel !== null) ? (
                <DownloadReportLink
                  href={`/api/reports/bloom-distribution/${subject.id}`}
                  label="Bloom Distribution"
                />
              ) : null}
              {canManageCOs ? <CreateCourseOutcomeDialog subjectId={subject.id} /> : null}
            </div>
          </div>

          {subject.courseOutcomes.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No course outcomes yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {subject.courseOutcomes.map((co) => (
                <li key={co.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">
                        {co.code}{" "}
                        <span className="font-normal text-muted-foreground">v{co.version}</span>
                        {co.bloomLevel ? (
                          <Badge variant="outline" className="ml-2">
                            {co.bloomLevel}
                          </Badge>
                        ) : null}
                      </p>
                      <p className="text-sm text-muted-foreground">{co.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <OutcomeStatusActions
                        status={co.status}
                        canSubmit={canManageCOs}
                        canApprove={canApproveCOs}
                        onSubmit={submitCourseOutcome.bind(null, co.id)}
                        onApprove={approveCourseOutcome.bind(null, co.id)}
                        onReject={rejectCourseOutcome.bind(null, co.id)}
                      />
                      {canManageCOs && co.status === "APPROVED" && !co.nextVersion ? (
                        <NewCoVersionButton
                          onCreate={createNewCourseOutcomeVersion.bind(null, co.id)}
                        />
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="mapping" className="flex flex-col gap-6">
          {!latestFrameworkVersion ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              This programme has no outcome framework version yet. Create one on the{" "}
              <Link href={`/academic/programmes/${subject.programmeId}`} className="underline">
                programme&apos;s page
              </Link>{" "}
              before mapping COs to POs/PSOs.
            </p>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">CO-PO Mapping</h2>
                    <p className="text-sm text-muted-foreground">
                      Against {latestFrameworkVersion.versionLabel}. 0 = none, 1 = low, 2 = medium,
                      3 = high (PLAN.md 11.1).
                    </p>
                  </div>
                  <DownloadReportLink href={`/api/reports/co-po-mapping/${subject.id}?kind=PO`} />
                </div>
                <div className="mt-2">
                  <MappingMatrix
                    rows={subject.courseOutcomes.map((co) => ({ id: co.id, code: co.code }))}
                    columns={latestFrameworkVersion.programmeOutcomes.map((po) => ({
                      id: po.id,
                      code: po.code,
                    }))}
                    cellValues={coCellValuesPo}
                    canEdit={canManageMapping}
                    onSetCell={async (rowId, columnId, strength) => {
                      "use server";
                      await setCoPoMapping(subject.id, rowId, columnId, strength);
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">CO-PSO Mapping</h2>
                  <DownloadReportLink href={`/api/reports/co-po-mapping/${subject.id}?kind=PSO`} />
                </div>
                <div className="mt-2">
                  <MappingMatrix
                    rows={subject.courseOutcomes.map((co) => ({ id: co.id, code: co.code }))}
                    columns={latestFrameworkVersion.programmeSpecificOutcomes.map((pso) => ({
                      id: pso.id,
                      code: pso.code,
                    }))}
                    cellValues={coCellValuesPso}
                    canEdit={canManageMapping}
                    onSetCell={async (rowId, columnId, strength) => {
                      "use server";
                      await setCoPsoMapping(subject.id, rowId, columnId, strength);
                    }}
                  />
                </div>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="attainment" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">CO Direct Attainment</h2>
            <div className="flex items-center gap-2">
              {subject.courseOutcomes.some((co) => co.coAttainmentResults.length > 0) ? (
                <DownloadReportLink href={`/api/reports/co-attainment/${subject.id}`} />
              ) : null}
              {canCalculateAttainment ? (
                <CalculateCoAttainmentForm
                  sessions={[...new Map(subject.offerings.map((o) => [o.session.id, o.session])).values()].map(
                    (s) => ({ id: s.id, label: s.name }),
                  )}
                  onCalculate={async (sessionId) => {
                    "use server";
                    await calculateCoAttainment(subject.id, sessionId);
                  }}
                />
              ) : null}
            </div>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            Only approved course outcomes are calculated. Formula: PLAN.md 14.2 (eligible students
            meeting the target / eligible assessed students). Policy values shown are whatever the
            programme&apos;s approved attainment policy specifies — manage that on the
            programme&apos;s page.
          </p>

          {subject.courseOutcomes.every((co) => co.coAttainmentResults.length === 0) ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No attainment calculated yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {subject.courseOutcomes
                .filter((co) => co.coAttainmentResults.length > 0)
                .map((co) => (
                  <li key={co.id} className="rounded-md border p-3">
                    <p className="text-sm font-medium">
                      {co.code} <span className="font-normal text-muted-foreground">v{co.version}</span>
                    </p>
                    <ul className="mt-2 flex flex-col gap-2">
                      {co.coAttainmentResults.map((result) => (
                        <li
                          key={result.id}
                          className="flex items-center justify-between gap-4 rounded border p-2 text-sm"
                        >
                          <div>
                            <p>
                              <span className="font-medium">
                                {result.achievementPercent.toString()}%
                              </span>{" "}
                              — Level {result.attainmentLevel} · Policy{" "}
                              {result.run.attainmentPolicyVersion.versionLabel}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {result.createdAt.toLocaleString()}
                              {result.run.isStale ? " · superseded by a newer calculation" : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {result.run.isStale ? <Badge variant="outline">Stale</Badge> : null}
                            <Badge variant={result.approvalState === "APPROVED" ? "default" : "secondary"}>
                              {result.approvalState}
                            </Badge>
                            {canApproveAttainment && result.approvalState !== "APPROVED" ? (
                              <RunActionButton
                                label="Approve"
                                successMessage="Attainment result approved."
                                onRun={approveCoAttainmentResult.bind(null, subject.id, result.id)}
                              />
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="improvement" className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Justification &amp; Improvement</h2>
              <p className="text-xs text-muted-foreground">
                Justify a calculated attainment result, propose an improvement plan once the
                justification is approved, then track actions through to completion evidence.
              </p>
            </div>
            {subject.courseOutcomes.some((co) => co.justifications.length > 0) ? (
              <DownloadReportLink href={`/api/reports/improvement/${subject.id}`} label="Download PDF" />
            ) : null}
          </div>

          <ul className="flex flex-col gap-4">
            {subject.courseOutcomes
              .filter((co) => co.coAttainmentResults.length > 0)
              .map((co) => (
                <li key={co.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">
                        {co.code}{" "}
                        <span className="font-normal text-muted-foreground">
                          — latest: {co.coAttainmentResults[0].achievementPercent.toString()}% ·
                          Level {co.coAttainmentResults[0].attainmentLevel}
                        </span>
                      </p>
                    </div>
                    {canManageCOs ? <CreateJustificationDialog courseOutcomeId={co.id} /> : null}
                  </div>

                  {co.justifications.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">No justification yet.</p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-3">
                      {co.justifications.map((j) => (
                        <li key={j.id} className="rounded border p-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm">{j.observation}</p>
                              {j.reason ? (
                                <p className="text-xs text-muted-foreground">Reason: {j.reason}</p>
                              ) : null}
                              <p className="mt-1 text-xs text-muted-foreground">
                                By {j.faculty.fullName}
                                {j.hod ? ` · reviewed by ${j.hod.fullName}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  j.status === "APPROVED"
                                    ? "default"
                                    : j.status === "REJECTED"
                                      ? "destructive"
                                      : "secondary"
                                }
                              >
                                {j.status}
                              </Badge>
                              {canManageCOs && j.status === "DRAFT" ? (
                                <RunActionButton
                                  label="Submit"
                                  variant="outline"
                                  successMessage="Submitted for HOD review."
                                  onRun={submitJustification.bind(null, j.id)}
                                />
                              ) : null}
                              {canApproveAttainment && j.status === "SUBMITTED" ? (
                                <>
                                  <RunActionButton
                                    label="Approve"
                                    successMessage="Justification approved."
                                    onRun={approveJustification.bind(null, j.id)}
                                  />
                                  <RunActionButton
                                    label="Reject"
                                    variant="outline"
                                    successMessage="Justification rejected."
                                    onRun={rejectJustification.bind(null, j.id)}
                                  />
                                </>
                              ) : null}
                            </div>
                          </div>

                          {j.status === "APPROVED" ? (
                            <div className="mt-3 border-t pt-3">
                              <div className="flex items-center justify-between">
                                <p className="text-xs font-medium text-muted-foreground">
                                  Proposed improvement plans
                                </p>
                                {canManageCOs ? (
                                  <CreateImprovementPlanDialog justificationId={j.id} />
                                ) : null}
                              </div>

                              {j.improvementPlans.length === 0 ? (
                                <p className="mt-2 text-xs text-muted-foreground">No plan yet.</p>
                              ) : (
                                <ul className="mt-2 flex flex-col gap-2">
                                  {j.improvementPlans.map((plan) => (
                                    <li key={plan.id} className="rounded border p-2">
                                      <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                          <p className="text-sm font-medium">{plan.objective}</p>
                                          <p className="text-xs text-muted-foreground">
                                            {plan.proposedAction}
                                          </p>
                                          {plan.targetDate ? (
                                            <p className="text-xs text-muted-foreground">
                                              Target: {plan.targetDate.toLocaleDateString()}
                                            </p>
                                          ) : null}
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <Badge
                                            variant={
                                              plan.status === "APPROVED"
                                                ? "default"
                                                : plan.status === "REJECTED"
                                                  ? "destructive"
                                                  : "secondary"
                                            }
                                          >
                                            {plan.status}
                                          </Badge>
                                          {canManageCOs && plan.status === "DRAFT" ? (
                                            <RunActionButton
                                              label="Submit"
                                              variant="outline"
                                              successMessage="Submitted for HOD review."
                                              onRun={submitImprovementPlan.bind(null, plan.id)}
                                            />
                                          ) : null}
                                          {canApproveAttainment && plan.status === "SUBMITTED" ? (
                                            <>
                                              <RunActionButton
                                                label="Approve"
                                                successMessage="Plan approved."
                                                onRun={approveImprovementPlan.bind(null, plan.id)}
                                              />
                                              <RunActionButton
                                                label="Reject"
                                                variant="outline"
                                                successMessage="Plan rejected."
                                                onRun={rejectImprovementPlan.bind(null, plan.id)}
                                              />
                                            </>
                                          ) : null}
                                        </div>
                                      </div>

                                      {plan.status === "APPROVED" ? (
                                        <div className="mt-2 border-t pt-2">
                                          <div className="flex items-center justify-between">
                                            <p className="text-xs font-medium text-muted-foreground">
                                              Actions
                                            </p>
                                            {canManageCOs ? (
                                              <CreateImprovementActionDialog
                                                improvementPlanId={plan.id}
                                              />
                                            ) : null}
                                          </div>

                                          {plan.actions.length === 0 ? (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                              No action yet.
                                            </p>
                                          ) : (
                                            <ul className="mt-2 flex flex-col gap-2">
                                              {plan.actions.map((act) => (
                                                <li key={act.id} className="rounded border p-2">
                                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <p className="text-sm">{act.description}</p>
                                                    {canManageCOs ? (
                                                      <CreateCompletionEvidenceDialog
                                                        improvementActionId={act.id}
                                                      />
                                                    ) : null}
                                                  </div>

                                                  {act.completionEvidence.length === 0 ? (
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                      No completion evidence yet.
                                                    </p>
                                                  ) : (
                                                    <ul className="mt-2 flex flex-col gap-1">
                                                      {act.completionEvidence.map((ev) => (
                                                        <li
                                                          key={ev.id}
                                                          className="flex flex-wrap items-start justify-between gap-2 rounded bg-muted/40 p-2 text-xs"
                                                        >
                                                          <div>
                                                            <p>{ev.actionTaken}</p>
                                                            {ev.outcomeObservation ? (
                                                              <p className="text-muted-foreground">
                                                                Outcome: {ev.outcomeObservation}
                                                              </p>
                                                            ) : null}
                                                          </div>
                                                          <div className="flex items-center gap-2">
                                                            <Badge
                                                              variant={
                                                                ev.hodApproved ? "default" : "secondary"
                                                              }
                                                            >
                                                              {ev.hodApproved ? "Verified" : "Pending"}
                                                            </Badge>
                                                            {canApproveAttainment && !ev.hodApproved ? (
                                                              <RunActionButton
                                                                label="Verify"
                                                                size="sm"
                                                                successMessage="Completion verified."
                                                                onRun={approveCompletionEvidence.bind(
                                                                  null,
                                                                  ev.id,
                                                                )}
                                                              />
                                                            ) : null}
                                                          </div>
                                                        </li>
                                                      ))}
                                                    </ul>
                                                  )}
                                                </li>
                                              ))}
                                            </ul>
                                          )}
                                        </div>
                                      ) : null}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
          </ul>
        </TabsContent>

        <TabsContent value="materials" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Study Materials</h2>
            {canManageCOs ? <UploadStudyMaterialDialog subjectId={subject.id} /> : null}
          </div>

          {subject.studyMaterials.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No study materials yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {subject.studyMaterials.map((material) => (
                <li
                  key={material.id}
                  className="flex items-center justify-between gap-4 rounded-md border p-3"
                >
                  <p className="text-sm font-medium">{material.title}</p>
                  <div className="flex items-center gap-2">
                    <DownloadReportLink
                      href={`/api/files/study-material/${material.id}`}
                      label="Download"
                    />
                    {canManageCOs ? (
                      <RunActionButton
                        label="Delete"
                        variant="outline"
                        successMessage="Material deleted."
                        onRun={deleteStudyMaterial.bind(null, subject.id, material.id)}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="lessonPlans" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Lesson Plans</h2>
            {canManageCOs ? <CreateLessonPlanDialog subjectId={subject.id} /> : null}
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            Faculty-facing teaching plans — not shown to students.
          </p>

          {subject.lessonPlans.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No lesson plans yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {subject.lessonPlans.map((plan) => (
                <li key={plan.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">{plan.title}</p>
                      <p className="text-xs text-muted-foreground">By {plan.faculty.fullName}</p>
                      {plan.content ? (
                        <p className="mt-1 text-sm text-muted-foreground">{plan.content}</p>
                      ) : null}
                    </div>
                    {canManageCOs ? (
                      <RunActionButton
                        label="Delete"
                        variant="outline"
                        successMessage="Lesson plan deleted."
                        onRun={deleteLessonPlan.bind(null, subject.id, plan.id)}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
