"use client";

import { useActionState } from "react";
import { addLandReceiptAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function ReceiptForm({ parcels }: { parcels: { id: string; khesra_number: string }[] }) {
  const [state, formAction] = useActionState(addLandReceiptAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Plot" name="parcelId" hint="Optional">
        <Select id="parcelId" name="parcelId" defaultValue="">
          <option value="">Not linked</option>
          {parcels.map((p) => (
            <option key={p.id} value={p.id}>
              {p.khesra_number}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Receipt number" name="receiptNumber" hint="Optional">
        <TextInput id="receiptNumber" name="receiptNumber" />
      </Field>
      <Field label="Financial year" name="financialYear" hint="Optional, e.g. 2024-25">
        <TextInput id="financialYear" name="financialYear" />
      </Field>
      <Field label="Payment date" name="paymentDate" hint="Optional">
        <TextInput id="paymentDate" name="paymentDate" type="date" />
      </Field>
      <Field label="Amount" name="amount" hint="Optional, INR">
        <TextInput id="amount" name="amount" type="number" step="any" min="0" />
      </Field>
      <Field label="Payer name (as recorded)" name="payerNameAsRecorded" hint="Optional">
        <TextInput id="payerNameAsRecorded" name="payerNameAsRecorded" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add receipt</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
