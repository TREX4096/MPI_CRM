import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";

export async function GET() {
  await requirePermission(PERMISSIONS.STUDENTS_MANAGE);

  const csv = buildCsv(
    ["Full Name", "Admission Number", "Roll Number", "Programme Code", "Admission Year", "Email", "Phone"],
    [["Asha Kumari", "MPI2026001", "01", "BBA", "2026", "asha@example.com", "9876543210"]],
  );

  return csvResponse(csv, "students-import-template.csv");
}
