import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { ParcelForm } from "./parcel-form";

export default async function ParcelsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: parcels }, { data: mauzas }, { data: khatas }] = await Promise.all([
    supabase
      .from("land_parcels")
      .select("id, khesra_number, sub_plot_number, parcel_status, original_area_text, area_sqm, mauza_id")
      .eq("family_id", current.familyId)
      .order("created_at", { ascending: false }),
    supabase.from("mauzas").select("id, name").order("name"),
    supabase.from("khatas").select("id, khata_number, mauza_id").eq("family_id", current.familyId),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Plots / Khesra" description="The central land record. Area is kept exactly as recorded alongside any safely converted m² value." />
      {canEdit && <ParcelForm mauzas={mauzas ?? []} khatas={khatas ?? []} />}
      <DataTable
        rows={parcels ?? []}
        rowHref={(p) => `/app/land/parcels/${p.id}`}
        emptyMessage="No plots recorded yet."
        columns={[
          { header: "Khesra", cell: (p) => [p.khesra_number, p.sub_plot_number].filter(Boolean).join("/") },
          { header: "Mauza", cell: (p) => mauzas?.find((m) => m.id === p.mauza_id)?.name ?? "—" },
          { header: "Area as recorded", cell: (p) => p.original_area_text ?? "unknown" },
          { header: "Area (m²)", cell: (p) => (p.area_sqm != null ? p.area_sqm.toFixed(2) : "not converted") },
          { header: "Status", cell: (p) => <StatusBadge status={p.parcel_status} /> },
        ]}
      />
    </div>
  );
}
