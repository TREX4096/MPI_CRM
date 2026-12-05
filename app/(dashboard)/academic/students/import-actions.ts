"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { parseCsvRecords } from "@/lib/import/csv-parse";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";
import type { ImportResult, ImportRowError } from "@/lib/import/types";

const REQUIRED_HEADERS = ["Full Name", "Admission Number", "Programme Code"];

export async function importStudents(_prevState: ImportResult, formData: FormData): Promise<ImportResult> {
  const user = await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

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

  const programmes = await prisma.programme.findMany({ where: { institutionId: institution.id } });
  const programmeByCode = new Map(programmes.map((p) => [p.code.toUpperCase(), p]));

  const existingAdmissionNumbers = new Set(
    (
      await prisma.student.findMany({
        where: { institutionId: institution.id },
        select: { admissionNumber: true },
      })
    ).map((s) => s.admissionNumber.toUpperCase()),
  );

  const rowErrors: ImportRowError[] = [];
  const seenInFile = new Set<string>();
  const toCreate: {
    fullName: string;
    admissionNumber: string;
    rollNumber: string | null;
    programmeId: string;
    admissionYear: number | null;
    email: string | null;
    phone: string | null;
  }[] = [];

  records.forEach((record, index) => {
    const rowNumber = index + 2; // header is row 1
    const messages: string[] = [];

    const fullName = record["Full Name"];
    const admissionNumber = record["Admission Number"];
    const programmeCode = record["Programme Code"];
    const rollNumber = record["Roll Number"] || null;
    const admissionYearRaw = record["Admission Year"];
    const email = record["Email"] || null;
    const phone = record["Phone"] || null;

    if (!fullName) messages.push("Full Name is required.");
    if (!admissionNumber) messages.push("Admission Number is required.");
    if (!programmeCode) messages.push("Programme Code is required.");

    let admissionYear: number | null = null;
    if (admissionYearRaw) {
      admissionYear = Number(admissionYearRaw);
      if (!Number.isInteger(admissionYear)) messages.push("Admission Year must be a whole number.");
    }

    const programme = programmeCode ? programmeByCode.get(programmeCode.toUpperCase()) : undefined;
    if (programmeCode && !programme) {
      messages.push(`No programme found with code "${programmeCode}".`);
    }

    if (admissionNumber) {
      const key = admissionNumber.toUpperCase();
      if (existingAdmissionNumbers.has(key)) {
        messages.push(`Admission Number "${admissionNumber}" already exists.`);
      } else if (seenInFile.has(key)) {
        messages.push(`Admission Number "${admissionNumber}" is duplicated in this file.`);
      } else {
        seenInFile.add(key);
      }
    }

    if (messages.length > 0) {
      rowErrors.push({ row: rowNumber, messages });
      return;
    }

    toCreate.push({
      fullName,
      admissionNumber,
      rollNumber,
      programmeId: programme!.id,
      admissionYear,
      email,
      phone,
    });
  });

  if (rowErrors.length > 0) {
    return { status: "error", rowErrors };
  }

  await prisma.student.createMany({
    data: toCreate.map((row) => ({ ...row, institutionId: institution.id })),
  });

  await recordAuditLog({
    userId: user.id,
    action: "STUDENTS_IMPORT",
    module: "academic",
    entityType: "Student",
    changeSummary: { count: toCreate.length },
  });

  revalidatePath("/academic/students");
  return { status: "success", created: toCreate.length };
}
