"use client";

import { useActionState } from "react";
import { addMutationAction, updateMutationStatusAction } from "./actions";
import { Field, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

const STATUSES = ["submitted", "under_process", "query_raised", "approved", "rejected", "appealed", "withdrawn", "unknown"];

export function MutationForm() {
  const [state, formAction] = useActionState(addMutationAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Application number" name="applicationNumber" hint="Optional">
        <TextInput id="applicationNumber" name="applicationNumber" />
      </Field>
      <Field label="Mutation type" name="mutationType" hint="Optional">
        <TextInput id="mutationType" name="mutationType" />
      </Field>
      <Field label="Application date" name="applicationDate" hint="Optional">
        <TextInput id="applicationDate" name="applicationDate" type="date" />
      </Field>
      <Field label="Authority" name="authority" hint="Optional">
        <TextInput id="authority" name="authority" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add mutation</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}

export function MutationStatusForm({ id, status }: { id: string; status: string }) {
  return (
    <form action={updateMutationStatusAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </form>
  );
}
