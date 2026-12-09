import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { MauzaForm } from "./mauza-form";

export default async function MauzasPage() {
  const { supabase, current } = await requireFamilyContext();
  const isAdmin = current.role === "super_admin" || current.role === "family_admin";

  const [{ data: mauzas }, { data: districts }, { data: anchals }, { data: halkas }] = await Promise.all([
    supabase.from("mauzas").select("id, name, name_hi, thana_number, district_id, anchal_id").order("name"),
    supabase.from("districts").select("id, name").order("name"),
    supabase.from("anchals").select("id, name, district_id").order("name"),
    supabase.from("halkas").select("id, name, anchal_id").order("name"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Mauzas / Revenue Villages" description="State → District → Subdivision → Anchal → Halka → Mauza" />
      {isAdmin && <MauzaForm districts={districts ?? []} anchals={anchals ?? []} halkas={halkas ?? []} />}
      <DataTable
        rows={mauzas ?? []}
        rowHref={(m) => `/app/land/mauzas/${m.id}`}
        emptyMessage="No Mauzas recorded yet."
        columns={[
          { header: "Name", cell: (m) => m.name },
          { header: "नाम (Hindi)", cell: (m) => m.name_hi ?? "—" },
          { header: "District", cell: (m) => districts?.find((d) => d.id === m.district_id)?.name ?? "—" },
          { header: "Thana no.", cell: (m) => m.thana_number ?? "unknown" },
        ]}
      />
    </div>
  );
}
