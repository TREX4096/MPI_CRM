import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";

export async function GET() {
  await requirePermission(PERMISSIONS.OBE_CO_MANAGE);

  const csv = buildCsv(
    ["Programme Code", "Subject Code", "CO Code", "Description", "Bloom Level"],
    [["BBA", "BBA101", "CO1", "Explain the core principles of management.", "UNDERSTAND"]],
  );

  return csvResponse(csv, "course-outcomes-import-template.csv");
}
