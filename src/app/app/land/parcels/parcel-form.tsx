"use client";

import { useActionState } from "react";
import { addParcelAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";
import { CONVERTIBLE_AREA_UNITS } from "@/lib/land/area";

export function ParcelForm({
  mauzas,
  khatas,
}: {
  mauzas: { id: string; name: string }[];
  khatas: { id: string; khata_number: string; mauza_id: string }[];
}) {
  const [state, formAction] = useActionState(addParcelAction, { error: null });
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
      <Field label="Khata" name="khataId" hint="Optional">
        <Select id="khataId" name="khataId" defaultValue="">
          <option value="">Unknown / not set</option>
          {khatas.map((k) => (
            <option key={k.id} value={k.id}>
              {k.khata_number}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Khesra number" name="khesraNumber" required hint="Exactly as recorded.">
        <TextInput id="khesraNumber" name="khesraNumber" required />
      </Field>
      <Field label="Sub-plot number" name="subPlotNumber" hint="Optional">
        <TextInput id="subPlotNumber" name="subPlotNumber" />
      </Field>
      <Field label="Survey type" name="surveyType" hint="Optional">
        <TextInput id="surveyType" name="surveyType" />
      </Field>
      <Field label="Survey year" name="surveyYear" hint="Optional">
        <TextInput id="surveyYear" name="surveyYear" />
      </Field>
      <Field label="Area value (as recorded)" name="originalAreaValue" hint="Optional">
        <TextInput id="originalAreaValue" name="originalAreaValue" type="number" step="any" min="0" />
      </Field>
      <Field label="Area unit" name="originalAreaUnit" hint="Only listed units auto-convert to m²; others still save as-is.">
        <Select id="originalAreaUnit" name="originalAreaUnit" defaultValue="">
          <option value="">Unknown / other</option>
          {CONVERTIBLE_AREA_UNITS.filter((u) => !["sqm", "sqft", "square_metre"].includes(u)).map((u) => (
            <option key={u} value={u}>
              {u.replaceAll("_", " ")}
            </option>
          ))}
          <option value="bigha">bigha (not auto-converted)</option>
          <option value="katha">katha (not auto-converted)</option>
          <option value="dhur">dhur (not auto-converted)</option>
        </Select>
      </Field>
      <Field label="Area text (as written)" name="originalAreaText" hint="Optional — paste the exact source text.">
        <TextInput id="originalAreaText" name="originalAreaText" />
      </Field>
      <Field label="Classification as recorded" name="landClassificationAsRecorded" hint="Optional">
        <TextInput id="landClassificationAsRecorded" name="landClassificationAsRecorded" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add plot</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
