"use client";

import { useActionState } from "react";
import { addFamilyPersonAction } from "./actions";
import { Field, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function PersonForm() {
  const [state, formAction] = useActionState(addFamilyPersonAction, { error: null });

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="min-w-[200px]">
        <Field label="Full name" name="fullName" required>
          <TextInput id="fullName" name="fullName" required />
        </Field>
      </div>
      <div className="min-w-[200px]">
        <Field label="Name (Hindi)" name="nameHi">
          <TextInput id="nameHi" name="nameHi" />
        </Field>
      </div>
      <div className="min-w-[180px]">
        <Field label="Relationship" name="relationshipLabel" hint="e.g. father, grandmother">
          <TextInput id="relationshipLabel" name="relationshipLabel" />
        </Field>
      </div>
      <SubmitButton>Add person</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}
