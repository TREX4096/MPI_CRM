"use client";

import { useActionState } from "react";
import { addCaseEventAction, linkCaseParcelAction } from "../actions";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function LinkCaseParcelForm({ caseId, parcels }: { caseId: string; parcels: { id: string; khesra_number: string }[] }) {
  const [state, formAction] = useActionState(linkCaseParcelAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <input type="hidden" name="caseId" value={caseId} />
      <div className="min-w-[200px]">
        <Field label="Plot" name="parcelId" required>
          <Select id="parcelId" name="parcelId" required defaultValue="">
            <option value="" disabled>
              Choose…
            </option>
            {parcels.map((p) => (
              <option key={p.id} value={p.id}>
                {p.khesra_number}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="min-w-[200px]">
        <Field label="Nature of involvement" name="natureOfInvolvement" hint="Optional">
          <TextInput id="natureOfInvolvement" name="natureOfInvolvement" />
        </Field>
      </div>
      <SubmitButton>Link plot</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}

export function CaseEventForm({ caseId }: { caseId: string }) {
  const [state, formAction] = useActionState(addCaseEventAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="caseId" value={caseId} />
      <Field label="Event date" name="eventDate" hint="Optional">
        <TextInput id="eventDate" name="eventDate" type="date" />
      </Field>
      <Field label="Event type" name="eventType" hint="Optional">
        <TextInput id="eventType" name="eventType" />
      </Field>
      <Field label="Next hearing date" name="nextDate" hint="Optional">
        <TextInput id="nextDate" name="nextDate" type="date" />
      </Field>
      <div className="sm:col-span-2 lg:col-span-4">
        <Field label="Order summary" name="orderSummary" hint="Optional">
          <TextArea id="orderSummary" name="orderSummary" rows={2} />
        </Field>
      </div>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add event</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
