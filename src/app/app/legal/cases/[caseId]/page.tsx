import { notFound } from "next/navigation";
import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { LinkCaseParcelForm, CaseEventForm } from "./forms";

export default async function CaseDetailPage({ params }: { params: Promise<{ caseId: string }> }) {
  const { caseId } = await params;
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const { data: courtCase } = await supabase
    .from("court_cases")
    .select("id, case_number, case_type, court_name, filing_date, current_status, next_hearing_date, outcome_summary, appeal_status, notes")
    .eq("family_id", current.familyId)
    .eq("id", caseId)
    .single();
  if (!courtCase) notFound();

  const [{ data: parcelLinks }, { data: events }, { data: parcels }] = await Promise.all([
    supabase.from("case_parcels").select("id, nature_of_involvement, land_parcels(khesra_number)").eq("family_id", current.familyId).eq("case_id", caseId),
    supabase.from("case_events").select("id, event_date, event_type, order_summary, next_date").eq("family_id", current.familyId).eq("case_id", caseId).order("event_date", { ascending: false }),
    supabase.from("land_parcels").select("id, khesra_number").eq("family_id", current.familyId),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Case ${courtCase.case_number ?? "(number unknown)"}`}
        description={`${courtCase.case_type ?? "type unknown"} · ${courtCase.court_name ?? "court unknown"}`}
        action={<StatusBadge status={courtCase.current_status} />}
      />

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Linked plots</h2>
        {canEdit && <div className="mb-3"><LinkCaseParcelForm caseId={caseId} parcels={parcels ?? []} /></div>}
        <DataTable
          rows={parcelLinks ?? []}
          emptyMessage="No plots linked yet."
          columns={[
            { header: "Khesra", cell: (l) => (l.land_parcels as { khesra_number: string } | null)?.khesra_number ?? "—" },
            { header: "Involvement", cell: (l) => l.nature_of_involvement ?? "—" },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Hearings & orders</h2>
        {canEdit && <div className="mb-3"><CaseEventForm caseId={caseId} /></div>}
        <DataTable
          rows={events ?? []}
          emptyMessage="No hearings or orders recorded yet."
          columns={[
            { header: "Date", cell: (e) => e.event_date ?? "unknown" },
            { header: "Type", cell: (e) => e.event_type ?? "—" },
            { header: "Order summary", cell: (e) => e.order_summary ?? "—" },
            { header: "Next date", cell: (e) => e.next_date ?? "—" },
          ]}
        />
      </section>
    </div>
  );
}
