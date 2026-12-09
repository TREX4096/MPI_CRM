"use client";

import { useActionState } from "react";
import { addDeedAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

const DEED_TYPES = ["sale", "gift", "partition", "exchange", "settlement", "will", "court_decree", "other", "unknown"];

export function DeedForm() {
  const [state, formAction] = useActionState(addDeedAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Deed number" name="deedNumber" hint="Optional">
        <TextInput id="deedNumber" name="deedNumber" />
      </Field>
      <Field label="Deed type" name="deedType" required>
        <Select id="deedType" name="deedType" required defaultValue="sale">
          {DEED_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replaceAll("_", " ")}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Registration date" name="registrationDate" hint="Optional">
        <TextInput id="registrationDate" name="registrationDate" type="date" />
      </Field>
      <Field label="Registration office" name="registrationOffice" hint="Optional">
        <TextInput id="registrationOffice" name="registrationOffice" />
      </Field>
      <Field label="Consideration amount" name="considerationAmount" hint="Optional, INR">
        <TextInput id="considerationAmount" name="considerationAmount" type="number" step="any" min="0" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add deed</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
