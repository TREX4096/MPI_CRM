import Link from "next/link";
import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { UploadForm } from "./upload-form";
import { ReviewForm } from "./review-form";
import { DOCUMENT_CHECKLIST_ORDER } from "@/lib/documents/constants";

export default async function DocumentsPage() {
  const { supabase, current } = await requireFamilyContext();
  const canEdit = current.role !== "family_viewer";

  const [{ data: documents }, { data: parcels }] = await Promise.all([
    supabase
      .from("documents")
      .select("id, category, original_filename, document_number, document_date, verification_status, uploaded_at")
      .eq("family_id", current.familyId)
      .order("uploaded_at", { ascending: false }),
    supabase.from("land_parcels").select("id, khesra_number").eq("family_id", current.familyId),
  ]);

  const checklistCounts = Object.fromEntries(
    DOCUMENT_CHECKLIST_ORDER.map((cat) => [cat, (documents ?? []).filter((d) => d.category === cat).length]),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Documents" description="Upload, link and review Khatiyan, receipts, LPC, Naksha, legal documents and deeds." />

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Checklist order</h2>
        <ol className="flex flex-wrap gap-2 text-xs text-slate-600">
          {DOCUMENT_CHECKLIST_ORDER.map((cat, idx) => (
            <li key={cat} className="rounded-full bg-slate-100 px-3 py-1">
              {idx + 1}. {cat.replaceAll("_", " ")} ({checklistCounts[cat]})
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-slate-400">This display order does not constrain storage — every document is also searchable by category independently.</p>
      </section>

      <p className="rounded-md bg-slate-100 p-3 text-xs text-slate-500">
        Phase 8 (OCR-assisted extraction) is not implemented yet. All metadata here is entered manually and nothing is
        marked verified without a human reviewer, by design — see plan.md section 9, Phase 8.
      </p>

      {canEdit && <UploadForm parcels={parcels ?? []} />}

      <DataTable
        rows={documents ?? []}
        emptyMessage="No documents uploaded yet."
        columns={[
          { header: "Category", cell: (d) => d.category.replaceAll("_", " ") },
          {
            header: "File",
            cell: (d) => (
              <Link href={`/app/documents/${d.id}/download`} className="text-blue-700 hover:underline">
                {d.original_filename}
              </Link>
            ),
          },
          { header: "Document no.", cell: (d) => d.document_number ?? "unknown" },
          { header: "Date", cell: (d) => d.document_date ?? "unknown" },
          { header: "Verification", cell: (d) => <StatusBadge status={d.verification_status} /> },
          ...(canEdit
            ? [{ header: "Review", cell: (d: { id: string; verification_status: string }) => (d.verification_status === "pending_review" ? <ReviewForm documentId={d.id} /> : null) }]
            : []),
        ]}
      />
    </div>
  );
}
