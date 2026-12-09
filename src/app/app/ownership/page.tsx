import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { OwnershipForm } from "./ownership-form";
import { closeOwnershipInterestAction } from "./actions";

export default async function OwnershipPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: interests }, { data: parcels }, { data: people }, { data: deeds }] = await Promise.all([
    supabase
      .from("ownership_interests")
      .select("id, share_numerator, share_denominator, interest_type, acquisition_type, valid_from, valid_until, verification_status, land_parcels(khesra_number), family_people(full_name)")
      .eq("family_id", current.familyId)
      .order("created_at", { ascending: false }),
    supabase.from("land_parcels").select("id, khesra_number").eq("family_id", current.familyId),
    supabase.from("family_people").select("id, full_name").eq("family_id", current.familyId),
    supabase.from("deeds").select("id, deed_number").eq("family_id", current.familyId),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Ownership" description="Current and historical ownership interests. Transfers close a prior record; they never erase it." />
      {canEdit && <OwnershipForm parcels={parcels ?? []} people={people ?? []} deeds={deeds ?? []} />}
      <DataTable
        rows={interests ?? []}
        emptyMessage="No ownership interests recorded yet."
        columns={[
          { header: "Plot", cell: (r) => (r.land_parcels as { khesra_number: string } | null)?.khesra_number ?? "—" },
          { header: "Person", cell: (r) => (r.family_people as { full_name: string } | null)?.full_name ?? "—" },
          { header: "Share", cell: (r) => (r.share_numerator != null && r.share_denominator != null ? `${r.share_numerator}/${r.share_denominator}` : "unknown") },
          { header: "Type", cell: (r) => `${r.interest_type} · ${r.acquisition_type}` },
          { header: "Valid from → until", cell: (r) => `${r.valid_from ?? "unknown"} → ${r.valid_until ?? "present"}` },
          { header: "Verification", cell: (r) => <StatusBadge status={r.verification_status} /> },
          ...(canEdit
            ? [
                {
                  header: "",
                  cell: (r: { id: string; valid_until: string | null }) =>
                    !r.valid_until ? (
                      <form action={closeOwnershipInterestAction} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={r.id} />
                        <input type="date" name="validUntil" className="rounded border border-slate-300 px-1 py-0.5 text-xs" required />
                        <button type="submit" className="text-xs text-slate-600 hover:underline">
                          Close
                        </button>
                      </form>
                    ) : null,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
