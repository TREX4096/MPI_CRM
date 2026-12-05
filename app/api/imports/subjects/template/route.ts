import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";

export async function GET() {
  await requirePermission(PERMISSIONS.ACADEMIC_SUBJECTS_MANAGE);

  const csv = buildCsv(
    ["Code", "Name", "Programme Code", "Subject Type Code", "Credits", "Lecture Hours", "Tutorial Hours", "Practical Hours"],
    [["BBA101", "Principles of Management", "BBA", "CORE", "4", "3", "1", "0"]],
  );

  return csvResponse(csv, "subjects-import-template.csv");
}
