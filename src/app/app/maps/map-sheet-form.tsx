"use client";

import { useActionState } from "react";
import { addMapSheetAction, addParcelGeometryAction } from "./actions";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function MapSheetForm({ mauzas }: { mauzas: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(addMapSheetAction, { error: null });
  return (
    <form action={formAction} encType="multipart/form-data" className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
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
      <Field label="Sheet number" name="sheetNumber" hint="Optional">
        <TextInput id="sheetNumber" name="sheetNumber" />
      </Field>
      <Field label="Survey year" name="surveyYear" hint="Optional">
        <TextInput id="surveyYear" name="surveyYear" />
      </Field>
      <Field label="Scan (PDF/JPEG/PNG/TIFF)" name="file" hint="Optional">
        <input id="file" name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/tiff" className="mt-1 w-full text-sm" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add map sheet</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}

export function ParcelGeometryForm({ parcels }: { parcels: { id: string; khesra_number: string }[] }) {
  const [state, formAction] = useActionState(addParcelGeometryAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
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
      <Field label="Geometry source" name="geometrySource" required hint="Be honest about how reliable this boundary is.">
        <Select id="geometrySource" name="geometrySource" required defaultValue="approximate_point">
          <option value="user_supplied">user supplied</option>
          <option value="georeferenced_scan">georeferenced scan</option>
          <option value="approximate_point">approximate point</option>
          <option value="derived">derived</option>
          <option value="unknown">unknown</option>
        </Select>
      </Field>
      <div className="col-span-full">
        <Field label="GeoJSON" name="geojsonText" required hint='Paste a GeoJSON geometry or Feature, e.g. {"type":"Point","coordinates":[85.1,25.6]}'>
          <TextArea id="geojsonText" name="geojsonText" required rows={4} className="font-mono text-xs" />
        </Field>
      </div>
      <Field label="Accuracy (metres)" name="accuracyMeters" hint="Optional">
        <TextInput id="accuracyMeters" name="accuracyMeters" type="number" step="any" min="0" />
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add geometry</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
