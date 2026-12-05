"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { parseCsvRecords } from "@/lib/import/csv-parse";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";
import type { ImportResult, ImportRowError } from "@/lib/import/types";

const REQUIRED_HEADERS = ["Code", "Name", "Programme Code"];

export async function importSubjects(_prevState: ImportResult, formData: FormData): Promise<ImportResult> {
  const user = await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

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

  const [programmes, subjectTypes, existingSubjects] = await Promise.all([
    prisma.programme.findMany({ where: { institutionId: institution.id } }),
    prisma.subjectType.findMany(),
    prisma.subject.findMany({ select: { programmeId: true, code: true } }),
  ]);
  const programmeByCode = new Map(programmes.map((p) => [p.code.toUpperCase(), p]));
  const subjectTypeByCode = new Map(subjectTypes.map((t) => [t.code.toUpperCase(), t]));
  const existingKeys = new Set(existingSubjects.map((s) => `${s.programmeId}:${s.code.toUpperCase()}`));

  const rowErrors: ImportRowError[] = [];
  const seenInFile = new Set<string>();
  const toCreate: {
    code: string;
    name: string;
    programmeId: string;
    subjectTypeId: string | null;
    credits: number | null;
    lectureHours: number | null;
    tutorialHours: number | null;
    practicalHours: number | null;
  }[] = [];

  records.forEach((record, index) => {
    const rowNumber = index + 2;
    const messages: string[] = [];

    const code = record["Code"];
    const name = record["Name"];
    const programmeCode = record["Programme Code"];
    const subjectTypeCode = record["Subject Type Code"];
    const creditsRaw = record["Credits"];
    const lectureHoursRaw = record["Lecture Hours"];
    const tutorialHoursRaw = record["Tutorial Hours"];
    const practicalHoursRaw = record["Practical Hours"];

    if (!code) messages.push("Code is required.");
    if (!name) messages.push("Name is required.");
    if (!programmeCode) messages.push("Programme Code is required.");

    const programme = programmeCode ? programmeByCode.get(programmeCode.toUpperCase()) : undefined;
    if (programmeCode && !programme) {
      messages.push(`No programme found with code "${programmeCode}".`);
    }

    let subjectTypeId: string | null = null;
    if (subjectTypeCode) {
      const subjectType = subjectTypeByCode.get(subjectTypeCode.toUpperCase());
      if (!subjectType) {
        messages.push(`No subject type found with code "${subjectTypeCode}".`);
      } else {
        subjectTypeId = subjectType.id;
      }
    }

    const parseOptionalNumber = (raw: string, label: string) => {
      if (!raw) return null;
      const value = Number(raw);
      if (Number.isNaN(value)) {
        messages.push(`${label} must be a number.`);
        return null;
      }
      return value;
    };
    const credits = parseOptionalNumber(creditsRaw, "Credits");
    const lectureHours = parseOptionalNumber(lectureHoursRaw, "Lecture Hours");
    const tutorialHours = parseOptionalNumber(tutorialHoursRaw, "Tutorial Hours");
    const practicalHours = parseOptionalNumber(practicalHoursRaw, "Practical Hours");

    if (code && programme) {
      const key = `${programme.id}:${code.toUpperCase()}`;
      if (existingKeys.has(key)) {
        messages.push(`Subject code "${code}" already exists for this programme.`);
      } else if (seenInFile.has(key)) {
        messages.push(`Subject code "${code}" is duplicated in this file for this programme.`);
      } else {
        seenInFile.add(key);
      }
    }

    if (messages.length > 0) {
      rowErrors.push({ row: rowNumber, messages });
      return;
    }

    toCreate.push({
      code,
      name,
      programmeId: programme!.id,
      subjectTypeId,
      credits,
      lectureHours: lectureHours === null ? null : Math.trunc(lectureHours),
      tutorialHours: tutorialHours === null ? null : Math.trunc(tutorialHours),
      practicalHours: practicalHours === null ? null : Math.trunc(practicalHours),
    });
  });

  if (rowErrors.length > 0) {
    return { status: "error", rowErrors };
  }

  await prisma.subject.createMany({ data: toCreate });

  await recordAuditLog({
    userId: user.id,
    action: "SUBJECTS_IMPORT",
    module: "academic",
    entityType: "Subject",
    changeSummary: { count: toCreate.length },
  });

  revalidatePath("/academic/subjects");
  return { status: "success", created: toCreate.length };
}
