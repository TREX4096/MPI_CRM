import { NextResponse } from "next/server";
import { requireFamilyContext } from "@/lib/family/context";

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

// Server-only export, scoped by RLS to the caller's own family, with a
// corresponding audit_logs entry (plan.md section 8: "Add an export audit
// event"). Never includes identity numbers or document contents.
export async function GET() {
  const { supabase, current } = await requireFamilyContext();

  const { data: parcels } = await supabase
    .from("land_parcels")
    .select("khesra_number, sub_plot_number, survey_type, survey_year, original_area_text, area_sqm, parcel_status, mauzas(name), khatas(khata_number)")
    .eq("family_id", current.familyId)
    .order("khesra_number");

  await supabase.rpc("log_export_event", {
    p_family_id: current.familyId,
    p_action: "land_register.exported",
    p_entity_type: "land_parcels",
  });

  const header = ["Mauza", "Khata", "Khesra", "Sub-plot", "Survey", "Area (as recorded)", "Area (m²)", "Status"];
  const rows = (parcels ?? []).map((p) => [
    (p.mauzas as { name: string } | null)?.name ?? "",
    (p.khatas as { khata_number: string } | null)?.khata_number ?? "",
    p.khesra_number,
    p.sub_plot_number ?? "",
    [p.survey_type, p.survey_year].filter(Boolean).join(" "),
    p.original_area_text ?? "",
    p.area_sqm ?? "",
    p.parcel_status,
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="land-register-${current.familyId}.csv"`,
    },
  });
}
