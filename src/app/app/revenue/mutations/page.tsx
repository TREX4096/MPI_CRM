import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { MutationForm, MutationStatusForm } from "./mutation-form";

export default async function MutationsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const { data: mutations } = await supabase
    .from("mutations")
    .select("id, application_number, mutation_type, status, authority")
    .eq("family_id", current.familyId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <PageHeader title="Mutation" />
      {canEdit && <MutationForm />}
      <DataTable
        rows={mutations ?? []}
        emptyMessage="No mutation applications recorded yet."
        columns={[
          { header: "Application no.", cell: (m) => m.application_number ?? "unknown" },
          { header: "Type", cell: (m) => m.mutation_type ?? "—" },
          { header: "Authority", cell: (m) => m.authority ?? "—" },
          { header: "Status", cell: (m) => (canEdit ? <MutationStatusForm id={m.id} status={m.status} /> : <StatusBadge status={m.status} />) },
        ]}
      />
    </div>
  );
}
