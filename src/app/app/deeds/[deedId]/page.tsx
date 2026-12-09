import { notFound } from "next/navigation";
import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { PartyForm, LinkParcelForm } from "./party-form";

export default async function DeedDetailPage({ params }: { params: Promise<{ deedId: string }> }) {
  const { deedId } = await params;
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const { data: deed } = await supabase
    .from("deeds")
    .select("id, deed_number, deed_type, registration_date, registration_office, consideration_amount, notes")
    .eq("family_id", current.familyId)
    .eq("id", deedId)
    .single();
  if (!deed) notFound();

  const [{ data: parties }, { data: links }, { data: people }, { data: parcels }] = await Promise.all([
    supabase.from("deed_parties").select("id, party_role, person_name_as_recorded, address_as_recorded").eq("family_id", current.familyId).eq("deed_id", deedId),
    supabase.from("deed_parcels").select("id, share_numerator, share_denominator, land_parcels(id, khesra_number)").eq("family_id", current.familyId).eq("deed_id", deedId),
    supabase.from("family_people").select("id, full_name").eq("family_id", current.familyId),
    supabase.from("land_parcels").select("id, khesra_number").eq("family_id", current.familyId),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Deed ${deed.deed_number ?? "(number unknown)"}`}
        description={`${deed.deed_type.replaceAll("_", " ")} · registered ${deed.registration_date ?? "date unknown"}${deed.registration_office ? ` · ${deed.registration_office}` : ""}`}
      />

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Parties</h2>
        {canEdit && <div className="mb-3"><PartyForm deedId={deedId} people={people ?? []} /></div>}
        <DataTable
          rows={parties ?? []}
          emptyMessage="No parties recorded yet."
          columns={[
            { header: "Role", cell: (p) => p.party_role },
            { header: "Name as recorded", cell: (p) => p.person_name_as_recorded },
            { header: "Address", cell: (p) => p.address_as_recorded ?? "—" },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Linked plots</h2>
        {canEdit && <div className="mb-3"><LinkParcelForm deedId={deedId} parcels={parcels ?? []} /></div>}
        <DataTable
          rows={links ?? []}
          emptyMessage="No plots linked to this deed yet."
          columns={[
            { header: "Khesra", cell: (l) => (l.land_parcels as { khesra_number: string } | null)?.khesra_number ?? "—" },
            { header: "Transferred share", cell: (l) => (l.share_numerator != null && l.share_denominator != null ? `${l.share_numerator}/${l.share_denominator}` : "unknown") },
          ]}
        />
      </section>
    </div>
  );
}
