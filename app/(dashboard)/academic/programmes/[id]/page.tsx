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
import { CreateSemesterDialog } from "@/components/academic/create-semester-dialog";
import { CreateFrameworkVersionDialog } from "@/components/academic/create-framework-version-dialog";
import { CreateOutcomeDialog } from "@/components/academic/create-outcome-dialog";
import { OutcomeStatusActions } from "@/components/academic/outcome-status-actions";
import { CreateAttainmentPolicyVersionDialog } from "@/components/academic/create-attainment-policy-version-dialog";
import { RunActionButton } from "@/components/academic/run-action-button";
import { BackButton } from "@/components/navigation/back-button";
import {
  createProgrammeOutcome,
  createProgrammeSpecificOutcome,
  submitProgrammeOutcome,
  approveProgrammeOutcome,
  rejectProgrammeOutcome,
  submitProgrammeSpecificOutcome,
  approveProgrammeSpecificOutcome,
  rejectProgrammeSpecificOutcome,
} from "./outcomes-actions";
import { approveAttainmentPolicyVersion } from "./attainment-actions";
import {
  calculateProgrammeOutcomeAttainment,
  calculateProgrammeSpecificOutcomeAttainment,
  approveOutcomeAttainmentResult,
} from "./po-attainment-actions";
import type { AttainmentPolicyConfig } from "@/lib/attainment/types";
import { DownloadReportLink } from "@/components/academic/download-report-link";
import { CreateFeedbackFormDialog } from "@/components/academic/create-feedback-form-dialog";
import { CreateFeedbackQuestionDialog } from "@/components/academic/create-feedback-question-dialog";

export const metadata = { title: "Programme | MPI ERP" };

export default async function ProgrammeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAnyPermission([
    PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE,
    PERMISSIONS.OBE_PO_MANAGE,
    PERMISSIONS.OBE_ATTAINMENT_CALCULATE,
    PERMISSIONS.OBE_ATTAINMENT_APPROVE,
  ]);
  const canManageProgramme = hasPermission(user, PERMISSIONS.ACADEMIC_PROGRAMMES_MANAGE);
  const canManageOutcomes = hasPermission(user, PERMISSIONS.OBE_PO_MANAGE);
  const canCalculateAttainment = hasPermission(user, PERMISSIONS.OBE_ATTAINMENT_CALCULATE);
  const canApproveAttainment = hasPermission(user, PERMISSIONS.OBE_ATTAINMENT_APPROVE);

  const { id } = await params;

  const programme = await prisma.programme.findUnique({
    where: { id },
    include: {
      department: true,
      semesters: {
        include: { session: true, _count: { select: { classSections: true } } },
        orderBy: { number: "asc" },
      },
      outcomeFrameworkVersions: {
        include: {
          programmeOutcomes: {
            include: {
              attainmentResults: {
                include: { run: { include: { attainmentPolicyVersion: true } } },
                orderBy: { createdAt: "desc" },
                take: 3,
              },
            },
          },
          programmeSpecificOutcomes: {
            include: {
              attainmentResults: {
                include: { run: { include: { attainmentPolicyVersion: true } } },
                orderBy: { createdAt: "desc" },
                take: 3,
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!programme) notFound();

  const sessions = await prisma.academicSession.findMany({
    orderBy: { startDate: "desc" },
  });

  const feedbackForms = await prisma.feedbackForm.findMany({
    where: { programmeId: id },
    include: {
      programmeOutcome: { select: { code: true } },
      programmeSpecificOutcome: { select: { code: true } },
      questions: { include: { options: true }, orderBy: { createdAt: "asc" } },
      _count: { select: { responses: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const attainmentPolicy = await prisma.attainmentPolicy.findFirst({
    where: { programmeId: id },
    include: { versions: { orderBy: { createdAt: "desc" } } },
  });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackButton fallbackHref="/academic/programmes" />
        <h1 className="mt-1 text-2xl font-semibold">{programme.name}</h1>
        <p className="text-sm text-muted-foreground">
          {programme.code} · {programme.programmeType}
          {programme.department ? ` · ${programme.department.name}` : ""}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Programme details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Duration</p>
            <p className="font-medium">
              {programme.durationYears ? `${programme.durationYears} years` : "Not set"}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Semester count</p>
            <p className="font-medium">{programme.semesterCount ?? "Not confirmed"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Award</p>
            <p className="font-medium">{programme.award ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Status</p>
            <Badge variant={programme.isActive ? "default" : "outline"}>
              {programme.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="semesters">
        <TabsList>
          <TabsTrigger value="semesters">Semesters</TabsTrigger>
          {canManageOutcomes || programme.outcomeFrameworkVersions.length > 0 ? (
            <TabsTrigger value="outcomes">Outcome Framework</TabsTrigger>
          ) : null}
          {canCalculateAttainment || canApproveAttainment || (attainmentPolicy?.versions.length ?? 0) > 0 ? (
            <TabsTrigger value="attainment">Attainment</TabsTrigger>
          ) : null}
          {canManageOutcomes || feedbackForms.length > 0 ? (
            <TabsTrigger value="feedback">Feedback</TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="semesters" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Semesters</h2>
            {canManageProgramme ? (
              <CreateSemesterDialog
                programmeId={programme.id}
                sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
              />
            ) : null}
          </div>

          {sessions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Create an academic session first (Academic Years) before adding semesters.
            </p>
          ) : programme.semesters.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No semesters yet for this programme.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Semester</TableHead>
                  <TableHead>Session</TableHead>
                  <TableHead>Sections</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {programme.semesters.map((semester) => (
                  <TableRow key={semester.id}>
                    <TableCell className="font-medium">
                      <Link href={`/academic/semesters/${semester.id}`} className="hover:underline">
                        {semester.name ?? `Semester ${semester.number}`}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {semester.session.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {semester._count.classSections}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        <TabsContent value="outcomes" className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Outcome framework versions</h2>
              <p className="text-sm text-muted-foreground">
                Versions this programme&apos;s approved PO/PSO set over time (PLAN.md 10.1).
              </p>
            </div>
            {canManageOutcomes ? (
              <CreateFrameworkVersionDialog
                programmeId={programme.id}
                sessions={sessions.map((s) => ({ id: s.id, label: s.name }))}
              />
            ) : null}
          </div>

          {programme.outcomeFrameworkVersions.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No outcome framework version yet. Create one to start adding Programme Outcomes and
              Programme Specific Outcomes.
            </p>
          ) : (
            programme.outcomeFrameworkVersions.map((version) => (
              <Card key={version.id}>
                <CardHeader>
                  <CardTitle className="text-base">{version.versionLabel}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Programme Outcomes (PO)</h3>
                      {canManageOutcomes ? (
                        <CreateOutcomeDialog
                          kind="PO"
                          frameworkVersionId={version.id}
                          action={createProgrammeOutcome}
                        />
                      ) : null}
                    </div>
                    {version.programmeOutcomes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No POs yet.</p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {version.programmeOutcomes.map((po) => (
                          <li key={po.id} className="rounded-md border p-3">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-medium">{po.code}</p>
                                <p className="text-sm text-muted-foreground">{po.description}</p>
                              </div>
                              <OutcomeStatusActions
                                status={po.status}
                                canSubmit={canManageOutcomes}
                                canApprove={canManageOutcomes}
                                onSubmit={submitProgrammeOutcome.bind(null, po.id)}
                                onApprove={approveProgrammeOutcome.bind(null, po.id)}
                                onReject={rejectProgrammeOutcome.bind(null, po.id)}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Programme Specific Outcomes (PSO)</h3>
                      {canManageOutcomes ? (
                        <CreateOutcomeDialog
                          kind="PSO"
                          frameworkVersionId={version.id}
                          action={createProgrammeSpecificOutcome}
                        />
                      ) : null}
                    </div>
                    {version.programmeSpecificOutcomes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No PSOs yet.</p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {version.programmeSpecificOutcomes.map((pso) => (
                          <li key={pso.id} className="rounded-md border p-3">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-medium">{pso.code}</p>
                                <p className="text-sm text-muted-foreground">{pso.description}</p>
                              </div>
                              <OutcomeStatusActions
                                status={pso.status}
                                canSubmit={canManageOutcomes}
                                canApprove={canManageOutcomes}
                                onSubmit={submitProgrammeSpecificOutcome.bind(null, pso.id)}
                                onApprove={approveProgrammeSpecificOutcome.bind(null, pso.id)}
                                onReject={rejectProgrammeSpecificOutcome.bind(null, pso.id)}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="attainment" className="flex flex-col gap-6">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Attainment Policy</h2>
                <p className="text-sm text-muted-foreground">
                  Only an APPROVED version can be used to calculate CO/PO/PSO attainment.
                </p>
              </div>
              {canCalculateAttainment ? (
                <CreateAttainmentPolicyVersionDialog programmeId={programme.id} />
              ) : null}
            </div>

            {!attainmentPolicy || attainmentPolicy.versions.length === 0 ? (
              <p className="mt-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No attainment policy version yet.
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {attainmentPolicy.versions.map((version) => {
                  const config = version.config as unknown as AttainmentPolicyConfig;
                  return (
                    <li key={version.id} className="rounded-md border p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <p className="font-medium">{version.versionLabel}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant={version.status === "APPROVED" ? "default" : "secondary"}>
                            {version.status}
                          </Badge>
                          {canApproveAttainment && version.status !== "APPROVED" ? (
                            <RunActionButton
                              label="Approve"
                              successMessage="Policy version approved."
                              onRun={approveAttainmentPolicyVersion.bind(null, programme.id, version.id)}
                            />
                          ) : null}
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Threshold {config.studentAchievementThresholdPercent}% · Levels{" "}
                        {config.attainmentLevelBoundaries
                          .map((b) => `L${b.level}≥${b.minPercent}%`)
                          .join(", ")}{" "}
                        · Direct/Indirect {config.directWeight * 100}/{config.indirectWeight * 100} ·
                        Absent: {config.absentTreatment}, Exempted: {config.exemptedTreatment},
                        Not-assessed: {config.notAssessedTreatment}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">PO / PSO Direct Attainment</h2>
              <div className="flex gap-2">
                <DownloadReportLink
                  href={`/api/reports/programme-obe/${programme.id}`}
                  label="Programme OBE Report"
                />
                {programme.outcomeFrameworkVersions[0]?.programmeOutcomes.some(
                  (po) => po.attainmentResults.length > 0,
                ) ? (
                  <DownloadReportLink
                    href={`/api/reports/po-attainment/${programme.id}`}
                    label="PO Report"
                  />
                ) : null}
                {programme.outcomeFrameworkVersions[0]?.programmeSpecificOutcomes.some(
                  (pso) => pso.attainmentResults.length > 0,
                ) ? (
                  <DownloadReportLink
                    href={`/api/reports/pso-attainment/${programme.id}`}
                    label="PSO Report"
                  />
                ) : null}
                {canCalculateAttainment ? (
                  <>
                    <RunActionButton
                      label="Calculate PO Attainment"
                      successMessage="PO attainment calculated."
                      onRun={calculateProgrammeOutcomeAttainment.bind(null, programme.id)}
                    />
                    <RunActionButton
                      label="Calculate PSO Attainment"
                      successMessage="PSO attainment calculated."
                      onRun={calculateProgrammeSpecificOutcomeAttainment.bind(null, programme.id)}
                    />
                  </>
                ) : null}
              </div>
            </div>
            <p className="-mt-1 text-xs text-muted-foreground">
              PO_j = SUM(CO_i x mapping strength) / SUM(mapping strength) across every calculated
              CO mapped to it (PLAN.md 15.1). Only COs that have already been calculated
              contribute — calculate CO attainment on each subject first.
            </p>

            {programme.outcomeFrameworkVersions.length === 0 ? (
              <p className="mt-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No outcome framework version yet.
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-1 gap-4 lg:grid-cols-2">
                {(["PO", "PSO"] as const).map((kind) => {
                  const latestVersion = programme.outcomeFrameworkVersions[0];
                  const outcomes =
                    kind === "PO"
                      ? latestVersion.programmeOutcomes
                      : latestVersion.programmeSpecificOutcomes;
                  return (
                    <div key={kind} className="flex flex-col gap-2">
                      <h3 className="text-sm font-semibold">{kind}s</h3>
                      {outcomes.length === 0 ? (
                        <p className="text-sm text-muted-foreground">None defined yet.</p>
                      ) : (
                        outcomes.map((outcome) => (
                          <div key={outcome.id} className="rounded-md border p-3 text-sm">
                            <p className="font-medium">{outcome.code}</p>
                            {outcome.attainmentResults.length === 0 ? (
                              <p className="text-xs text-muted-foreground">Not calculated yet.</p>
                            ) : (
                              <ul className="mt-1 flex flex-col gap-1">
                                {outcome.attainmentResults.map((result) => (
                                  <li
                                    key={result.id}
                                    className="flex items-center justify-between gap-2"
                                  >
                                    <span className="text-xs">
                                      Direct {result.directValue?.toString() ?? "—"}%
                                      {result.indirectValue !== null
                                        ? ` · Indirect ${result.indirectValue.toString()}%`
                                        : ""}{" "}
                                      · Final {result.finalValue.toString()}% · Policy{" "}
                                      {result.run.attainmentPolicyVersion.versionLabel}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      {result.run.isStale ? (
                                        <Badge variant="outline">Stale</Badge>
                                      ) : null}
                                      <Badge
                                        variant={
                                          result.approvalState === "APPROVED" ? "default" : "secondary"
                                        }
                                      >
                                        {result.approvalState}
                                      </Badge>
                                      {canApproveAttainment && result.approvalState !== "APPROVED" ? (
                                        <RunActionButton
                                          label="Approve"
                                          successMessage="Result approved."
                                          onRun={approveOutcomeAttainmentResult.bind(
                                            null,
                                            programme.id,
                                            kind === "PO" ? "po" : "pso",
                                            result.id,
                                          )}
                                        />
                                      ) : null}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Feedback &amp; Surveys</h2>
              <p className="text-sm text-muted-foreground">
                Indirect evidence (PLAN.md section 16) — a form linked to a PO/PSO feeds that
                outcome&apos;s indirect attainment the next time it&apos;s calculated. Only
                rating-type answers are used in the calculation.
              </p>
            </div>
            {canManageOutcomes ? (
              <CreateFeedbackFormDialog
                programmeId={programme.id}
                programmeOutcomes={(programme.outcomeFrameworkVersions[0]?.programmeOutcomes ?? []).map(
                  (po) => ({ id: po.id, code: po.code }),
                )}
                programmeSpecificOutcomes={(
                  programme.outcomeFrameworkVersions[0]?.programmeSpecificOutcomes ?? []
                ).map((pso) => ({ id: pso.id, code: pso.code }))}
              />
            ) : null}
          </div>

          {feedbackForms.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No feedback forms yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {feedbackForms.map((form) => (
                <li key={form.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium">{form.title}</p>
                      {form.description ? (
                        <p className="text-xs text-muted-foreground">{form.description}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {form.programmeOutcome ? (
                        <Badge variant="outline">PO {form.programmeOutcome.code}</Badge>
                      ) : form.programmeSpecificOutcome ? (
                        <Badge variant="outline">PSO {form.programmeSpecificOutcome.code}</Badge>
                      ) : (
                        <Badge variant="outline">General</Badge>
                      )}
                      <Badge variant="secondary">
                        {form._count.responses} response{form._count.responses === 1 ? "" : "s"}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-3 border-t pt-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground">Questions</p>
                      {canManageOutcomes ? <CreateFeedbackQuestionDialog formId={form.id} /> : null}
                    </div>
                    {form.questions.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">No questions yet.</p>
                    ) : (
                      <ul className="mt-2 flex flex-col gap-1">
                        {form.questions.map((q) => (
                          <li key={q.id} className="text-sm">
                            {q.text}{" "}
                            <span className="text-xs text-muted-foreground">
                              ({q.type === "rating" ? `rating 1-${q.options.length}` : "text"})
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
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
