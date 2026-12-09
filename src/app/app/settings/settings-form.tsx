"use client";

import { useActionState } from "react";
import { updateFamilySettingsAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function SettingsForm({ name, defaultLanguage, readOnly }: { name: string; defaultLanguage: string; readOnly: boolean }) {
  const [state, formAction] = useActionState(updateFamilySettingsAction, { error: null });

  return (
    <form action={formAction} className="max-w-md space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      <Field label="Workspace name" name="name" required>
        <TextInput id="name" name="name" defaultValue={name} required disabled={readOnly} />
      </Field>
      <Field label="Default language" name="defaultLanguage" required>
        <Select id="defaultLanguage" name="defaultLanguage" defaultValue={defaultLanguage} disabled={readOnly}>
          <option value="en">English</option>
          <option value="hi">Hindi</option>
        </Select>
      </Field>
      {!readOnly && (
        <>
          <SubmitButton>Save</SubmitButton>
          <FormError message={state.error} />
        </>
      )}
    </form>
  );
}
