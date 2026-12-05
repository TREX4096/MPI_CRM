import { requirePermission } from "@/lib/auth/dal";
import { PERMISSIONS } from "@/lib/permissions/constants";
import { buildCsv, csvResponse } from "@/lib/csv/build-csv";

export async function GET() {
  await requirePermission(PERMISSIONS.FACULTY_MANAGE);

  const csv = buildCsv(
    ["Full Name", "Employee Code", "Designation", "Department Code", "Email", "Phone"],
    [["Dr. Rohit Sharma", "MPIEMP001", "Assistant Professor", "CSE", "rohit@example.com", "9876543210"]],
  );

  return csvResponse(csv, "faculty-import-template.csv");
}
