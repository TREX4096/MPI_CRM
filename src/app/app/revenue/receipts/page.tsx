import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { ReceiptForm } from "./receipt-form";

export default async function ReceiptsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: receipts }, { data: parcels }] = await Promise.all([
    supabase
      .from("land_receipts")
      .select("id, receipt_number, financial_year, payment_date, amount, verification_status, parcel_id")
      .eq("family_id", current.familyId)
      .order("payment_date", { ascending: false, nullsFirst: false }),
    supabase.from("land_parcels").select("id, khesra_number").eq("family_id", current.familyId),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Land Receipts" description="Shows last receipt recorded by financial year — not a confirmation that payment is current." />
      {canEdit && <ReceiptForm parcels={parcels ?? []} />}
      <DataTable
        rows={receipts ?? []}
        emptyMessage="No land receipts recorded yet."
        columns={[
          { header: "Financial year", cell: (r) => r.financial_year ?? "payment year not confirmed" },
          { header: "Plot", cell: (r) => parcels?.find((p) => p.id === r.parcel_id)?.khesra_number ?? "—" },
          { header: "Receipt no.", cell: (r) => r.receipt_number ?? "unknown" },
          { header: "Amount", cell: (r) => (r.amount != null ? r.amount : "unknown") },
          { header: "Verification", cell: (r) => <StatusBadge status={r.verification_status} /> },
        ]}
      />
    </div>
  );
}
