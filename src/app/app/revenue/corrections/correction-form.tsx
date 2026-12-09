"use client";

import { useActionState } from "react";
import { addCorrectionAction } from "./actions";
import { Field, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function CorrectionForm() {
  const [state, formAction] = useActionState(addCorrectionAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Application number" name="applicationNumber" hint="Optional">
        <TextInput id="applicationNumber" name="applicationNumber" />
      </Field>
      <Field label="Correction type" name="correctionType" hint="Optional">
        <TextInput id="correctionType" name="correctionType" />
      </Field>
      <Field label="Application date" name="applicationDate" hint="Optional">
        <TextInput id="applicationDate" name="applicationDate" type="date" />
      </Field>
      <Field label="Authority" name="authority" hint="Optional">
        <TextInput id="authority" name="authority" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add correction application</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
