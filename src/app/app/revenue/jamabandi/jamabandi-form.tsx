"use client";

import { useActionState } from "react";
import { addJamabandiAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function JamabandiForm({ mauzas }: { mauzas: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(addJamabandiAction, { error: null });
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
      <Field label="Jamabandi number" name="jamabandiNumber" hint="Optional">
        <TextInput id="jamabandiNumber" name="jamabandiNumber" />
      </Field>
      <Field label="Raiyat name (as recorded)" name="raiyatNameAsRecorded" required>
        <TextInput id="raiyatNameAsRecorded" name="raiyatNameAsRecorded" required />
      </Field>
      <Field label="Khata number (as recorded)" name="khataNumberAsRecorded" hint="Optional">
        <TextInput id="khataNumberAsRecorded" name="khataNumberAsRecorded" />
      </Field>
      <Field label="Source date" name="sourceDate" hint="Optional">
        <TextInput id="sourceDate" name="sourceDate" type="date" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add Jamabandi</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
