import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";

export default async function AuditPage() {
  const { supabase, current } = await requireFamilyContext();

  const { data } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, actor_user_id, created_at")
    .eq("family_id", current.familyId)
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div>
      <PageHeader title="Audit History" description="Create/update/archive events for land records, ownership, documents, roles, cases and map geometry." />
      <DataTable
        rows={data ?? []}
        emptyMessage="No audit activity recorded yet."
        columns={[
          { header: "When", cell: (r) => new Date(r.created_at).toLocaleString() },
          { header: "Action", cell: (r) => r.action },
          { header: "Entity", cell: (r) => r.entity_type },
          { header: "Entity ID", cell: (r) => <span className="font-mono text-xs">{r.entity_id ?? "—"}</span> },
        ]}
      />
    </div>
  );
}
