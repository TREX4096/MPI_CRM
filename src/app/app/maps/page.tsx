import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { MapSheetForm, ParcelGeometryForm } from "./map-sheet-form";
import { MapExplorer } from "@/components/map/map-explorer";
import type { MapFeature } from "@/components/map/leaflet-map";

const BIHAR_CENTER: [number, number] = [25.6, 85.1];

export default async function MapsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: mapSheets }, { data: mauzas }, { data: parcels }, { data: geometries }] = await Promise.all([
    supabase.from("map_sheets").select("id, sheet_number, survey_year, georeferencing_status, mauza_id").eq("family_id", current.familyId).order("created_at", { ascending: false }),
    supabase.from("mauzas").select("id, name").order("name"),
    supabase.from("land_parcels").select("id, khesra_number").eq("family_id", current.familyId),
    supabase
      .from("parcel_geometries")
      .select("id, geometry_geojson, geometry_source, verification_status, land_parcels(khesra_number)")
      .eq("family_id", current.familyId),
  ]);

  const features: MapFeature[] = (geometries ?? []).map((g) => ({
    id: g.id,
    label: (g.land_parcels as { khesra_number: string } | null)?.khesra_number ?? "Plot",
    geojson: g.geometry_geojson,
    verificationStatus: g.verification_status,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Maps"
        description="Cadastral/Naksha scans and a geographical OSM view. Approximate or unverified boundaries are shown dashed and are never a legally surveyed boundary."
      />

      <MapExplorer features={features} center={BIHAR_CENTER} />

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Map sheets (Naksha)</h2>
        {canEdit && <div className="mb-3"><MapSheetForm mauzas={mauzas ?? []} /></div>}
        <DataTable
          rows={mapSheets ?? []}
          emptyMessage="No map sheets uploaded yet."
          columns={[
            { header: "Mauza", cell: (m) => mauzas?.find((mz) => mz.id === m.mauza_id)?.name ?? "—" },
            { header: "Sheet", cell: (m) => m.sheet_number ?? "—" },
            { header: "Survey year", cell: (m) => m.survey_year ?? "unknown" },
            { header: "Georeferencing", cell: (m) => <StatusBadge status={m.georeferencing_status} /> },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Plot geometry</h2>
        {canEdit && <div className="mb-3"><ParcelGeometryForm parcels={parcels ?? []} /></div>}
        <DataTable
          rows={geometries ?? []}
          emptyMessage="No plot geometry recorded yet."
          columns={[
            { header: "Plot", cell: (g) => (g.land_parcels as { khesra_number: string } | null)?.khesra_number ?? "—" },
            { header: "Source", cell: (g) => g.geometry_source.replaceAll("_", " ") },
            { header: "Verification", cell: (g) => <StatusBadge status={g.verification_status} /> },
          ]}
        />
      </section>
    </div>
  );
}
