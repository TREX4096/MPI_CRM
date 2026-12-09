import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { AddAnchalForm, AddDistrictForm, AddHalkaForm, AddSubdivisionForm } from "./forms";

export default async function DistrictsPage() {
  const { supabase, current } = await requireFamilyContext();
  const isAdmin = current.role === "super_admin" || current.role === "family_admin";

  const [{ data: districts }, { data: subdivisions }, { data: anchals }, { data: halkas }] = await Promise.all([
    supabase.from("districts").select("id, name, name_hi, official_code").order("name"),
    supabase.from("subdivisions").select("id, name, district_id").order("name"),
    supabase.from("anchals").select("id, name, district_id, subdivision_id").order("name"),
    supabase.from("halkas").select("id, name, anchal_id").order("name"),
  ]);

  return (
    <div className="space-y-10">
      <PageHeader
        title="Districts, Subdivisions, Anchal & Halka"
        description="Shared administrative-geography reference data. District names are seeded from public records; official codes, Subdivisions, Anchals and Halkas are added here as they are confirmed from source documents."
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Districts</h2>
        {isAdmin && <AddDistrictForm />}
        <DataTable
          rows={districts ?? []}
          columns={[
            { header: "Name", cell: (d) => d.name },
            { header: "नाम (Hindi)", cell: (d) => d.name_hi ?? "—" },
            { header: "Official code", cell: (d) => d.official_code ?? "unknown" },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Subdivisions</h2>
        {isAdmin && <AddSubdivisionForm districts={districts ?? []} />}
        <DataTable
          rows={subdivisions ?? []}
          columns={[
            { header: "Name", cell: (s) => s.name },
            { header: "District", cell: (s) => districts?.find((d) => d.id === s.district_id)?.name ?? "—" },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Anchal / Circle</h2>
        {isAdmin && <AddAnchalForm districts={districts ?? []} subdivisions={subdivisions ?? []} />}
        <DataTable
          rows={anchals ?? []}
          columns={[
            { header: "Name", cell: (a) => a.name },
            { header: "District", cell: (a) => districts?.find((d) => d.id === a.district_id)?.name ?? "—" },
            { header: "Subdivision", cell: (a) => subdivisions?.find((s) => s.id === a.subdivision_id)?.name ?? "unknown" },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-700">Halka</h2>
        {isAdmin && <AddHalkaForm anchals={anchals ?? []} />}
        <DataTable
          rows={halkas ?? []}
          columns={[
            { header: "Name", cell: (h) => h.name },
            { header: "Anchal", cell: (h) => anchals?.find((a) => a.id === h.anchal_id)?.name ?? "—" },
          ]}
        />
      </section>
    </div>
  );
}
