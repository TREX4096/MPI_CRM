"use client";

import { useActionState } from "react";
import { addLpcApplicationAction, updateLpcStatusAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

const LPC_STATUSES = ["not_applied", "preparing", "submitted", "objection_or_query", "approved_issued", "rejected", "withdrawn", "unknown"];

export function LpcForm({ mauzas }: { mauzas: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(addLpcApplicationAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Mauza" name="mauzaId" required>
        <Select id="mauzaId" name="mauzaId" required defaultValue="">
          <option value="" disabled>
            Choose…
          </option>
          {mauzas.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Application number" name="applicationNumber" hint="Optional">
        <TextInput id="applicationNumber" name="applicationNumber" />
      </Field>
      <Field label="Applicant name" name="applicantNameAsRecorded" hint="Optional">
        <TextInput id="applicantNameAsRecorded" name="applicantNameAsRecorded" />
      </Field>
      <Field label="Application date" name="applicationDate" hint="Optional">
        <TextInput id="applicationDate" name="applicationDate" type="date" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add LPC application</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}

export function LpcStatusForm({ id, status }: { id: string; status: string }) {
  return (
    <form action={updateLpcStatusAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
        {LPC_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replaceAll("_", " ")}
          </option>
        ))}
      </select>
      <input name="certificateNumber" placeholder="Certificate no." className="w-28 rounded-md border border-slate-300 px-2 py-1 text-xs" />
      <input name="issueDate" type="date" className="rounded-md border border-slate-300 px-2 py-1 text-xs" />
      <button type="submit" className="rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-700">
        Update
      </button>
    </form>
  );
}
