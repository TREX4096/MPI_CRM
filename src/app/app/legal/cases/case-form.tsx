"use client";

import { useActionState } from "react";
import { addCourtCaseAction, updateCaseStatusAction } from "./actions";
import { Field, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

const STATUSES = ["information_pending", "notice_received", "filed", "ongoing", "interim_order", "decided", "appeal_pending", "closed", "unknown"];

export function CaseForm() {
  const [state, formAction] = useActionState(addCourtCaseAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Case number" name="caseNumber" hint="Optional">
        <TextInput id="caseNumber" name="caseNumber" />
      </Field>
      <Field label="Case type" name="caseType" hint="Optional">
        <TextInput id="caseType" name="caseType" />
      </Field>
      <Field label="Court name" name="courtName" hint="Optional">
        <TextInput id="courtName" name="courtName" />
      </Field>
      <Field label="Filing date" name="filingDate" hint="Optional">
        <TextInput id="filingDate" name="filingDate" type="date" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add case</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}

export function CaseStatusForm({ id, status }: { id: string; status: string }) {
  return (
    <form action={updateCaseStatusAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <select name="currentStatus" defaultValue={status} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </form>
  );
}
