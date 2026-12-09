import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { CorrectionForm } from "./correction-form";

export default async function CorrectionsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const { data: corrections } = await supabase
    .from("correction_applications")
    .select("id, application_number, correction_type, status, authority")
    .eq("family_id", current.familyId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <PageHeader title="Corrections (Parimarjan)" description="Tracked separately from mutation." />
      {canEdit && <CorrectionForm />}
      <DataTable
        rows={corrections ?? []}
        emptyMessage="No correction applications recorded yet."
        columns={[
          { header: "Application no.", cell: (c) => c.application_number ?? "unknown" },
          { header: "Type", cell: (c) => c.correction_type ?? "—" },
          { header: "Authority", cell: (c) => c.authority ?? "—" },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
        ]}
      />
    </div>
  );
}
