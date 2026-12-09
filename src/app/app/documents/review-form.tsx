"use client";

import { useActionState } from "react";
import { reviewDocumentAction } from "./actions";

export function ReviewForm({ documentId }: { documentId: string }) {
  const [state, formAction] = useActionState(reviewDocumentAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="documentId" value={documentId} />
      <select name="verificationStatus" defaultValue="verified" className="rounded-md border border-slate-300 px-2 py-1 text-xs">
        <option value="verified">Verified</option>
        <option value="discrepancy_found">Discrepancy found</option>
        <option value="rejected">Rejected</option>
      </select>
      <input name="reviewNotes" placeholder="Note (optional)" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
      <button type="submit" className="rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-700">
        Review
      </button>
      {state.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}
