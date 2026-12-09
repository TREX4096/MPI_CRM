import { notFound } from "next/navigation";
import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { summarizeOwnershipShares } from "@/lib/land/ownership";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "ownership", label: "Ownership & history" },
  { key: "documents", label: "Documents" },
  { key: "revenue", label: "Revenue & Jamabandi" },
  { key: "lpc", label: "LPC & mutation" },
  { key: "legal", label: "Legal matters" },
  { key: "map", label: "Map & boundaries" },
  { key: "activity", label: "Activity" },
];

export default async function ParcelDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ parcelId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { parcelId } = await params;
  const { tab = "overview" } = await searchParams;
  const { supabase, current } = await requireFamilyContext();

  const { data: parcel } = await supabase
    .from("land_parcels")
    .select(
      "id, khesra_number, sub_plot_number, survey_type, survey_year, original_area_value, original_area_unit, original_area_text, area_sqm, land_classification_as_recorded, parcel_status, boundary_north, boundary_east, boundary_south, boundary_west, notes, mauza_id, khata_id, mauzas(name), khatas(khata_number)",
    )
    .eq("family_id", current.familyId)
    .eq("id", parcelId)
    .single();
  if (!parcel) notFound();

  const basePath = `/app/land/parcels/${parcelId}`;
  const mauzaName = (parcel.mauzas as { name: string } | null)?.name ?? "—";
  const khataNumber = (parcel.khatas as { khata_number: string } | null)?.khata_number ?? "unknown";

  return (
    <div>
      <PageHeader
        title={`Khesra ${[parcel.khesra_number, parcel.sub_plot_number].filter(Boolean).join("/")}`}
        description={`${mauzaName} · Khata ${khataNumber}`}
        action={<StatusBadge status={parcel.parcel_status} />}
      />
      <Tabs basePath={basePath} active={tab} tabs={TABS} />

      {tab === "overview" && (
        <dl className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Survey" value={[parcel.survey_type, parcel.survey_year].filter(Boolean).join(" ") || "unknown"} />
          <Info label="Area as recorded" value={parcel.original_area_text ?? "unknown"} />
          <Info label="Area (converted m²)" value={parcel.area_sqm != null ? parcel.area_sqm.toFixed(2) : "not converted — verify unit"} />
          <Info label="Classification" value={parcel.land_classification_as_recorded ?? "unknown"} />
          <Info label="Boundary (N/E/S/W)" value={[parcel.boundary_north, parcel.boundary_east, parcel.boundary_south, parcel.boundary_west].map((b) => b ?? "?").join(" / ")} />
          <Info label="Notes" value={parcel.notes ?? "—"} />
        </dl>
      )}

      {tab === "ownership" && <OwnershipTab parcelId={parcelId} />}
      {tab === "documents" && <DocumentsTab parcelId={parcelId} />}
      {tab === "revenue" && <RevenueTab parcelId={parcelId} />}
      {tab === "lpc" && <LpcTab parcelId={parcelId} />}
      {tab === "legal" && <LegalTab parcelId={parcelId} />}
      {tab === "map" && <MapTab parcelId={parcelId} mauzaId={parcel.mauza_id} />}
      {tab === "activity" && <ActivityTab parcelId={parcelId} />}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800">{value}</dd>
    </div>
  );
}

async function OwnershipTab({ parcelId }: { parcelId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const { data } = await supabase
    .from("ownership_interests")
    .select("id, share_numerator, share_denominator, interest_type, acquisition_type, valid_from, valid_until, verification_status, family_people(full_name)")
    .eq("family_id", current.familyId)
    .eq("parcel_id", parcelId)
    .order("valid_from", { ascending: true, nullsFirst: true });

  const rows = data ?? [];
  const active = rows.filter((r) => !r.valid_until);
  const summary = summarizeOwnershipShares(active.map((r) => ({ shareNumerator: r.share_numerator, shareDenominator: r.share_denominator })));

  return (
    <div className="space-y-3">
      {summary.status !== "unknown" && summary.status !== "complete" && (
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
          Recorded current shares total {(summary.totalAsDecimal! * 100).toFixed(1)}% ({summary.status.replaceAll("_", " ")}). This is a
          data-quality warning, not a block — add the missing share or correct the record when known.
        </p>
      )}
      <DataTable
        rows={rows}
        emptyMessage="No ownership interests recorded for this plot yet. Add them from the Ownership page."
        columns={[
          { header: "Person", cell: (r) => (r.family_people as { full_name: string } | null)?.full_name ?? "—" },
          { header: "Share", cell: (r) => (r.share_numerator != null && r.share_denominator != null ? `${r.share_numerator}/${r.share_denominator}` : "unknown") },
          { header: "Type", cell: (r) => `${r.interest_type} · ${r.acquisition_type}` },
          { header: "Valid from → until", cell: (r) => `${r.valid_from ?? "unknown"} → ${r.valid_until ?? "present"}` },
          { header: "Verification", cell: (r) => <StatusBadge status={r.verification_status} /> },
        ]}
      />
    </div>
  );
}

async function DocumentsTab({ parcelId }: { parcelId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const { data } = await supabase
    .from("document_links")
    .select("id, relationship_label, documents(id, category, original_filename, verification_status)")
    .eq("family_id", current.familyId)
    .eq("entity_type", "land_parcel")
    .eq("entity_id", parcelId);

  const rows = (data ?? []).map((link) => ({ id: link.id, doc: link.documents as { id: string; category: string; original_filename: string; verification_status: string } | null }));

  return (
    <DataTable
      rows={rows}
      emptyMessage="No documents linked to this plot yet."
      columns={[
        { header: "Category", cell: (r) => r.doc?.category ?? "—" },
        { header: "Filename", cell: (r) => r.doc?.original_filename ?? "—" },
        { header: "Verification", cell: (r) => <StatusBadge status={r.doc?.verification_status ?? "unknown"} /> },
      ]}
    />
  );
}

async function RevenueTab({ parcelId }: { parcelId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const [{ data: receipts }, { data: jamabandiLinks }] = await Promise.all([
    supabase.from("land_receipts").select("id, financial_year, payment_date, amount, verification_status").eq("family_id", current.familyId).eq("parcel_id", parcelId),
    supabase.from("jamabandi_parcels").select("id, area_as_recorded, jamabandi_records(jamabandi_number, raiyat_name_as_recorded)").eq("family_id", current.familyId).eq("parcel_id", parcelId),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Jamabandi</h3>
        <DataTable
          rows={jamabandiLinks ?? []}
          emptyMessage="No Jamabandi entries linked yet."
          columns={[
            { header: "Jamabandi no.", cell: (r) => (r.jamabandi_records as { jamabandi_number: string | null } | null)?.jamabandi_number ?? "unknown" },
            { header: "Raiyat (as recorded)", cell: (r) => (r.jamabandi_records as { raiyat_name_as_recorded: string } | null)?.raiyat_name_as_recorded ?? "—" },
            { header: "Area as recorded", cell: (r) => r.area_as_recorded ?? "unknown" },
          ]}
        />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Land receipts</h3>
        <DataTable
          rows={receipts ?? []}
          emptyMessage="No land receipts recorded yet. Last receipt recorded: none — payment year not confirmed."
          columns={[
            { header: "Financial year", cell: (r) => r.financial_year ?? "unknown" },
            { header: "Payment date", cell: (r) => r.payment_date ?? "unknown" },
            { header: "Amount", cell: (r) => (r.amount != null ? r.amount : "unknown") },
            { header: "Verification", cell: (r) => <StatusBadge status={r.verification_status} /> },
          ]}
        />
      </div>
    </div>
  );
}

async function LpcTab({ parcelId }: { parcelId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const [{ data: lpcLinks }, { data: mutationLinks }] = await Promise.all([
    supabase.from("lpc_application_parcels").select("id, lpc_applications(id, application_number, status, certificate_number)").eq("family_id", current.familyId).eq("parcel_id", parcelId),
    supabase.from("mutation_parcels").select("id, mutations(id, application_number, status)").eq("family_id", current.familyId).eq("parcel_id", parcelId),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">LPC applications</h3>
        <DataTable
          rows={lpcLinks ?? []}
          emptyMessage="No LPC application linked yet."
          columns={[
            { header: "Application no.", cell: (r) => (r.lpc_applications as { application_number: string | null } | null)?.application_number ?? "unknown" },
            { header: "Status", cell: (r) => <StatusBadge status={(r.lpc_applications as { status: string } | null)?.status ?? "unknown"} /> },
            { header: "Certificate no.", cell: (r) => (r.lpc_applications as { certificate_number: string | null } | null)?.certificate_number ?? "not issued" },
          ]}
        />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Mutation</h3>
        <DataTable
          rows={mutationLinks ?? []}
          emptyMessage="No mutation application linked yet."
          columns={[
            { header: "Application no.", cell: (r) => (r.mutations as { application_number: string | null } | null)?.application_number ?? "unknown" },
            { header: "Status", cell: (r) => <StatusBadge status={(r.mutations as { status: string } | null)?.status ?? "unknown"} /> },
          ]}
        />
      </div>
    </div>
  );
}

async function LegalTab({ parcelId }: { parcelId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const { data } = await supabase
    .from("case_parcels")
    .select("id, nature_of_involvement, court_cases(id, case_number, current_status, next_hearing_date)")
    .eq("family_id", current.familyId)
    .eq("parcel_id", parcelId);

  return (
    <div>
      <DataTable
        rows={data ?? []}
        emptyMessage="No court cases linked to this plot. (This does not itself confirm the plot is free of disputes.)"
        columns={[
          { header: "Case no.", cell: (r) => (r.court_cases as { case_number: string | null } | null)?.case_number ?? "unknown" },
          { header: "Status", cell: (r) => <StatusBadge status={(r.court_cases as { current_status: string } | null)?.current_status ?? "unknown"} /> },
          { header: "Next hearing", cell: (r) => (r.court_cases as { next_hearing_date: string | null } | null)?.next_hearing_date ?? "—" },
          { header: "Involvement", cell: (r) => r.nature_of_involvement ?? "—" },
        ]}
      />
    </div>
  );
}

async function MapTab({ parcelId, mauzaId }: { parcelId: string; mauzaId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const [{ data: geometries }, { data: mapSheets }] = await Promise.all([
    supabase.from("parcel_geometries").select("id, geometry_source, crs, accuracy_meters, verification_status").eq("family_id", current.familyId).eq("parcel_id", parcelId),
    supabase.from("map_sheets").select("id, sheet_number, georeferencing_status").eq("family_id", current.familyId).eq("mauza_id", mauzaId),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Plot geometry</h3>
        <DataTable
          rows={geometries ?? []}
          emptyMessage="No boundary geometry recorded. Nothing here should be read as a legally surveyed boundary."
          columns={[
            { header: "Source", cell: (r) => r.geometry_source.replaceAll("_", " ") },
            { header: "CRS", cell: (r) => r.crs },
            { header: "Accuracy (m)", cell: (r) => r.accuracy_meters ?? "unknown" },
            { header: "Verification", cell: (r) => <StatusBadge status={r.verification_status} /> },
          ]}
        />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700">Map sheets for this Mauza</h3>
        <DataTable
          rows={mapSheets ?? []}
          emptyMessage="No map sheets uploaded for this Mauza yet."
          columns={[
            { header: "Sheet", cell: (r) => r.sheet_number ?? "—" },
            { header: "Georeferencing", cell: (r) => <StatusBadge status={r.georeferencing_status} /> },
          ]}
        />
      </div>
    </div>
  );
}

async function ActivityTab({ parcelId }: { parcelId: string }) {
  const { supabase, current } = await requireFamilyContext();
  const { data } = await supabase
    .from("audit_logs")
    .select("id, action, created_at, actor_user_id")
    .eq("family_id", current.familyId)
    .eq("entity_type", "land_parcels")
    .eq("entity_id", parcelId)
    .order("created_at", { ascending: false });

  return (
    <DataTable
      rows={data ?? []}
      emptyMessage="No recorded activity for this plot's own record."
      columns={[
        { header: "When", cell: (r) => new Date(r.created_at).toLocaleString() },
        { header: "Action", cell: (r) => r.action },
      ]}
    />
  );
}
