import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { JamabandiForm } from "./jamabandi-form";

export default async function JamabandiPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: records }, { data: mauzas }] = await Promise.all([
    supabase
      .from("jamabandi_records")
      .select("id, jamabandi_number, raiyat_name_as_recorded, khata_number_as_recorded, verification_status, mauza_id")
      .eq("family_id", current.familyId)
      .order("created_at", { ascending: false }),
    supabase.from("mauzas").select("id, name").order("name"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Jamabandi / Register-II" />
      {canEdit && <JamabandiForm mauzas={mauzas ?? []} />}
      <DataTable
        rows={records ?? []}
        emptyMessage="No Jamabandi records yet."
        columns={[
          { header: "Jamabandi no.", cell: (r) => r.jamabandi_number ?? "unknown" },
          { header: "Raiyat (as recorded)", cell: (r) => r.raiyat_name_as_recorded },
          { header: "Mauza", cell: (r) => mauzas?.find((m) => m.id === r.mauza_id)?.name ?? "—" },
          { header: "Verification", cell: (r) => <StatusBadge status={r.verification_status} /> },
        ]}
      />
    </div>
  );
}
