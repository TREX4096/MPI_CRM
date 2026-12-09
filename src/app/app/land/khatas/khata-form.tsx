"use client";

import { useActionState } from "react";
import { addKhataAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function KhataForm({ mauzas }: { mauzas: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(addKhataAction, { error: null });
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
      <Field label="Khata number" name="khataNumber" required hint="As written in source, including leading zeros.">
        <TextInput id="khataNumber" name="khataNumber" required />
      </Field>
      <Field label="Survey type" name="surveyType" hint="Optional">
        <TextInput id="surveyType" name="surveyType" />
      </Field>
      <Field label="Survey year" name="surveyYear" hint="Optional">
        <TextInput id="surveyYear" name="surveyYear" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add Khata</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
