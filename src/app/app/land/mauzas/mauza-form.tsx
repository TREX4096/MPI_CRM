"use client";

import { useActionState } from "react";
import { addMauzaAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function MauzaForm({
  districts,
  anchals,
  halkas,
}: {
  districts: { id: string; name: string }[];
  anchals: { id: string; name: string; district_id: string }[];
  halkas: { id: string; name: string; anchal_id: string }[];
}) {
  const [state, formAction] = useActionState(addMauzaAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Mauza name" name="name" required>
        <TextInput id="name" name="name" required />
      </Field>
      <Field label="नाम (Hindi)" name="nameHi">
        <TextInput id="nameHi" name="nameHi" />
      </Field>
      <Field label="District" name="districtId" required>
        <Select id="districtId" name="districtId" required defaultValue="">
          <option value="" disabled>
            Choose…
          </option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Anchal" name="anchalId" required>
        <Select id="anchalId" name="anchalId" required defaultValue="">
          <option value="" disabled>
            Choose…
          </option>
          {anchals.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Halka" name="halkaId" hint="Optional">
        <Select id="halkaId" name="halkaId" defaultValue="">
          <option value="">Unknown / not set</option>
          {halkas.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Thana number" name="thanaNumber" hint="Optional">
        <TextInput id="thanaNumber" name="thanaNumber" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add Mauza</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
