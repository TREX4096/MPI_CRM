import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { CaseForm, CaseStatusForm } from "./case-form";

export default async function CourtCasesPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const { data: cases } = await supabase
    .from("court_cases")
    .select("id, case_number, case_type, court_name, current_status, next_hearing_date")
    .eq("family_id", current.familyId)
    .order("next_hearing_date", { ascending: true, nullsFirst: false });

  return (
    <div className="space-y-4">
      <PageHeader title="Legal Matters" description="Closing one linked case never by itself means a plot is clear of disputes." />
      {canEdit && <CaseForm />}
      <DataTable
        rows={cases ?? []}
        rowHref={(c) => `/app/legal/cases/${c.id}`}
        emptyMessage="No court cases recorded yet."
        columns={[
          { header: "Case no.", cell: (c) => c.case_number ?? "unknown" },
          { header: "Type", cell: (c) => c.case_type ?? "—" },
          { header: "Court", cell: (c) => c.court_name ?? "—" },
          { header: "Next hearing", cell: (c) => c.next_hearing_date ?? "—" },
          { header: "Status", cell: (c) => (canEdit ? <CaseStatusForm id={c.id} status={c.current_status} /> : c.current_status) },
        ]}
      />
    </div>
  );
}
