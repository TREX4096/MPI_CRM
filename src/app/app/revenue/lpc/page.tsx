import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { LpcForm, LpcStatusForm } from "./lpc-form";

export default async function LpcPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: applications }, { data: mauzas }] = await Promise.all([
    supabase
      .from("lpc_applications")
      .select("id, application_number, applicant_name_as_recorded, status, certificate_number, follow_up_date, mauza_id")
      .eq("family_id", current.familyId)
      .order("created_at", { ascending: false }),
    supabase.from("mauzas").select("id, name").order("name"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="LPC — Land Possession Certificate (दखल-कब्जा प्रमाण पत्र)"
        description="A possession-related administrative certificate. It does not by itself establish conclusive title — interpret alongside other records."
      />
      {canEdit && <LpcForm mauzas={mauzas ?? []} />}
      <DataTable
        rows={applications ?? []}
        emptyMessage="No LPC applications recorded yet."
        columns={[
          { header: "Application no.", cell: (a) => a.application_number ?? "unknown" },
          { header: "Mauza", cell: (a) => mauzas?.find((m) => m.id === a.mauza_id)?.name ?? "—" },
          { header: "Applicant", cell: (a) => a.applicant_name_as_recorded ?? "—" },
          { header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
          { header: "Certificate no.", cell: (a) => a.certificate_number ?? "not issued" },
          ...(canEdit ? [{ header: "Update", cell: (a: { id: string; status: string }) => <LpcStatusForm id={a.id} status={a.status} /> }] : []),
        ]}
      />
    </div>
  );
}
