"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/prisma/client";
import { recordAuditLog } from "@/lib/logging/audit";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { parseCsvRecords } from "@/lib/import/csv-parse";
import { getCurrentInstitution, NO_INSTITUTION_ERROR } from "@/lib/academic/current-institution";
import type { ImportResult, ImportRowError } from "@/lib/import/types";

const REQUIRED_HEADERS = ["Full Name", "Employee Code"];

export async function importFaculty(_prevState: ImportResult, formData: FormData): Promise<ImportResult> {
  const user = await requirePermission(PERMISSIONS.FACULTY_MANAGE);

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

  const departments = await prisma.department.findMany({ where: { institutionId: institution.id } });
  const departmentByCode = new Map(departments.map((d) => [d.code.toUpperCase(), d]));

  const existingEmployeeCodes = new Set(
    (
      await prisma.faculty.findMany({
        where: { institutionId: institution.id },
        select: { employeeCode: true },
      })
    ).map((f) => f.employeeCode.toUpperCase()),
  );

  const rowErrors: ImportRowError[] = [];
  const seenInFile = new Set<string>();
  const toCreate: {
    fullName: string;
    employeeCode: string;
    designation: string | null;
    departmentId: string | null;
    email: string | null;
    phone: string | null;
  }[] = [];

  records.forEach((record, index) => {
    const rowNumber = index + 2;
    const messages: string[] = [];

    const fullName = record["Full Name"];
    const employeeCode = record["Employee Code"];
    const designation = record["Designation"] || null;
    const departmentCode = record["Department Code"];
    const email = record["Email"] || null;
    const phone = record["Phone"] || null;

    if (!fullName) messages.push("Full Name is required.");
    if (!employeeCode) messages.push("Employee Code is required.");

    let departmentId: string | null = null;
    if (departmentCode) {
      const department = departmentByCode.get(departmentCode.toUpperCase());
      if (!department) {
        messages.push(`No department found with code "${departmentCode}".`);
      } else {
        departmentId = department.id;
      }
    }

    if (employeeCode) {
      const key = employeeCode.toUpperCase();
      if (existingEmployeeCodes.has(key)) {
        messages.push(`Employee Code "${employeeCode}" already exists.`);
      } else if (seenInFile.has(key)) {
        messages.push(`Employee Code "${employeeCode}" is duplicated in this file.`);
      } else {
        seenInFile.add(key);
      }
    }

    if (messages.length > 0) {
      rowErrors.push({ row: rowNumber, messages });
      return;
    }

    toCreate.push({ fullName, employeeCode, designation, departmentId, email, phone });
  });

  if (rowErrors.length > 0) {
    return { status: "error", rowErrors };
  }

  await prisma.faculty.createMany({
    data: toCreate.map((row) => ({ ...row, institutionId: institution.id })),
  });

  await recordAuditLog({
    userId: user.id,
    action: "FACULTY_IMPORT",
    module: "academic",
    entityType: "Faculty",
    changeSummary: { count: toCreate.length },
  });

  revalidatePath("/academic/faculty");
  return { status: "success", created: toCreate.length };
}
