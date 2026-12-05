"use server";

import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { parseCsvRecords } from "@/lib/import/csv-parse";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";
import { BLOOM_LEVEL_VALUES } from "@/lib/validations/outcome";
import type { ImportResult, ImportRowError } from "@/lib/import/types";

const REQUIRED_HEADERS = ["Programme Code", "Subject Code", "CO Code", "Description"];

/**
 * Every imported CO lands as DRAFT, whatever the file says -- CO approval
 * means a reviewer looked at this exact description, and a bulk import
 * is not a reviewer. This is what makes bulk CO import safe to offer at
 * all (see PROGRESS.md's earlier note on why this was first deferred).
 */
export async function importCourseOutcomes(
  _prevState: ImportResult,
  formData: FormData,
): Promise<ImportResult> {
  const user = await requirePermission(PERMISSIONS.OBE_CO_MANAGE);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", rowErrors: [], formError: "Choose a CSV file to import." };
  }

  const institution = await getCurrentInstitution();
  if (!institution) {
    return { status: "error", rowErrors: [], formError: NO_INSTITUTION_ERROR };
  }

  const text = await file.text();
  const records = parseCsvRecords(text);
  if (records.length === 0) {
    return { status: "error", rowErrors: [], formError: "The file has no data rows." };
  }

  const missingHeaders = REQUIRED_HEADERS.filter((h) => !(h in records[0]));
  if (missingHeaders.length > 0) {
    return {
      status: "error",
      rowErrors: [],
      formError: `Missing required column(s): ${missingHeaders.join(", ")}.`,
    };
  }

  const subjects = await prisma.subject.findMany({
    where: { programme: { institutionId: institution.id } },
    select: { id: true, code: true, programmeId: true, programme: { select: { code: true } } },
  });
  const subjectByProgrammeAndCode = new Map(
    subjects.map((s) => [`${s.programme.code.toUpperCase()}:${s.code.toUpperCase()}`, s]),
  );

  const existingCOs = await prisma.courseOutcome.findMany({
    where: { subjectId: { in: subjects.map((s) => s.id) }, version: 1 },
    select: { subjectId: true, code: true },
  });
  const existingKeys = new Set(existingCOs.map((co) => `${co.subjectId}:${co.code.toUpperCase()}`));

  const rowErrors: ImportRowError[] = [];
  const seenInFile = new Set<string>();
  const toCreate: { subjectId: string; code: string; description: string; bloomLevel: (typeof BLOOM_LEVEL_VALUES)[number] | null }[] = [];

  records.forEach((record, index) => {
    const rowNumber = index + 2;
    const messages: string[] = [];

    const programmeCode = record["Programme Code"];
    const subjectCode = record["Subject Code"];
    const coCode = record["CO Code"];
    const description = record["Description"];
    const bloomRaw = record["Bloom Level"]?.toUpperCase();

    if (!programmeCode) messages.push("Programme Code is required.");
    if (!subjectCode) messages.push("Subject Code is required.");
    if (!coCode) messages.push("CO Code is required.");
    if (!description || description.length < 10) {
      messages.push("Description is required (at least 10 characters).");
    }

    let bloomLevel: (typeof BLOOM_LEVEL_VALUES)[number] | null = null;
    if (bloomRaw) {
      if (!(BLOOM_LEVEL_VALUES as readonly string[]).includes(bloomRaw)) {
        messages.push(`"${record["Bloom Level"]}" is not a valid Bloom level.`);
      } else {
        bloomLevel = bloomRaw as (typeof BLOOM_LEVEL_VALUES)[number];
      }
    }

    const subject =
      programmeCode && subjectCode
        ? subjectByProgrammeAndCode.get(`${programmeCode.toUpperCase()}:${subjectCode.toUpperCase()}`)
        : undefined;
    if (programmeCode && subjectCode && !subject) {
      messages.push(`No subject "${subjectCode}" found in programme "${programmeCode}".`);
    }

    if (subject && coCode) {
      const key = `${subject.id}:${coCode.toUpperCase()}`;
      if (existingKeys.has(key)) {
        messages.push(`CO "${coCode}" already exists for subject "${subjectCode}".`);
      } else if (seenInFile.has(key)) {
        messages.push(`CO "${coCode}" is duplicated in this file for subject "${subjectCode}".`);
      } else {
        seenInFile.add(key);
      }
    }

    if (messages.length > 0) {
      rowErrors.push({ row: rowNumber, messages });
      return;
    }

    toCreate.push({ subjectId: subject!.id, code: coCode, description, bloomLevel });
  });

  if (rowErrors.length > 0) {
    return { status: "error", rowErrors };
  }

  await prisma.courseOutcome.createMany({
    data: toCreate.map((row) => ({ ...row, createdByUserId: user.id, status: "DRAFT" as const })),
  });

  await recordAuditLog({
    userId: user.id,
    action: "COURSE_OUTCOMES_IMPORT",
    module: "obe",
    entityType: "CourseOutcome",
    changeSummary: { count: toCreate.length },
  });

  return { status: "success", created: toCreate.length };
}
