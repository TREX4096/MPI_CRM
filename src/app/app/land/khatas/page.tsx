import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { KhataForm } from "./khata-form";

export default async function KhatasPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: khatas }, { data: mauzas }] = await Promise.all([
    supabase
      .from("khatas")
      .select("id, khata_number, survey_type, survey_year, mauza_id")
      .eq("family_id", current.familyId)
      .order("created_at", { ascending: false }),
    supabase.from("mauzas").select("id, name").order("name"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Khatas" description="Khata identifiers preserve leading zeros and local formats exactly as recorded." />
      {canEdit && <KhataForm mauzas={mauzas ?? []} />}
      <DataTable
        rows={khatas ?? []}
        emptyMessage="No Khatas recorded yet."
        columns={[
          { header: "Khata number", cell: (k) => k.khata_number },
          { header: "Mauza", cell: (k) => mauzas?.find((m) => m.id === k.mauza_id)?.name ?? "—" },
          { header: "Survey", cell: (k) => [k.survey_type, k.survey_year].filter(Boolean).join(" ") || "unknown" },
        ]}
      />
    </div>
  );
}
