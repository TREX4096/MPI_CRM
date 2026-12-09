import { notFound } from "next/navigation";
import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";

export default async function MauzaDetailPage({ params }: { params: Promise<{ mauzaId: string }> }) {
  const { mauzaId } = await params;
  const { supabase, current } = await requireFamilyContext();

  const { data: mauza } = await supabase
    .from("mauzas")
    .select("id, name, name_hi, thana_number, official_code, alternate_names, notes")
    .eq("id", mauzaId)
    .single();
  if (!mauza) notFound();

  const [{ data: khatas }, { data: parcels }, { data: mapSheets }] = await Promise.all([
    supabase.from("khatas").select("id, khata_number, survey_type, survey_year").eq("family_id", current.familyId).eq("mauza_id", mauzaId),
    supabase
      .from("land_parcels")
      .select("id, khesra_number, sub_plot_number, parcel_status, original_area_text")
      .eq("family_id", current.familyId)
      .eq("mauza_id", mauzaId),
    supabase.from("map_sheets").select("id, sheet_number, survey_year, georeferencing_status").eq("family_id", current.familyId).eq("mauza_id", mauzaId),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={mauza.name}
        description={[mauza.name_hi, mauza.thana_number ? `Thana ${mauza.thana_number}` : null, mauza.official_code ?? "official code unknown"]
          .filter(Boolean)
          .join(" · ")}
      />

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Khatas</h2>
        <DataTable
          rows={khatas ?? []}
          emptyMessage="No Khatas recorded for this Mauza yet."
          columns={[
            { header: "Khata number", cell: (k) => k.khata_number },
            { header: "Survey", cell: (k) => [k.survey_type, k.survey_year].filter(Boolean).join(" ") || "unknown" },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Plots / Khesra</h2>
        <DataTable
          rows={parcels ?? []}
          rowHref={(p) => `/app/land/parcels/${p.id}`}
          emptyMessage="No plots recorded for this Mauza yet."
          columns={[
            { header: "Khesra", cell: (p) => [p.khesra_number, p.sub_plot_number].filter(Boolean).join("/") },
            { header: "Area as recorded", cell: (p) => p.original_area_text ?? "unknown" },
            { header: "Status", cell: (p) => p.parcel_status },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Map sheets</h2>
        <DataTable
          rows={mapSheets ?? []}
          emptyMessage="No map sheets uploaded for this Mauza yet."
          columns={[
            { header: "Sheet", cell: (m) => m.sheet_number ?? "—" },
            { header: "Survey year", cell: (m) => m.survey_year ?? "unknown" },
            { header: "Georeferencing", cell: (m) => m.georeferencing_status },
          ]}
        />
      </section>
    </div>
  );
}
