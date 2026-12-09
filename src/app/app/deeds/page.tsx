import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { DeedForm } from "./deed-form";

export default async function DeedsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const { data: deeds } = await supabase
    .from("deeds")
    .select("id, deed_number, deed_type, registration_date, registration_office")
    .eq("family_id", current.familyId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <PageHeader title="Deeds" description="A deed may cover multiple plots; a plot may be referenced by multiple deeds over time." />
      {canEdit && <DeedForm />}
      <DataTable
        rows={deeds ?? []}
        rowHref={(d) => `/app/deeds/${d.id}`}
        emptyMessage="No deeds recorded yet."
        columns={[
          { header: "Deed number", cell: (d) => d.deed_number ?? "unknown" },
          { header: "Type", cell: (d) => d.deed_type.replaceAll("_", " ") },
          { header: "Registration date", cell: (d) => d.registration_date ?? "unknown" },
          { header: "Office", cell: (d) => d.registration_office ?? "—" },
        ]}
      />
    </div>
  );
}
