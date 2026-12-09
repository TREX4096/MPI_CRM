"use client";

import { useActionState } from "react";
import { uploadDocumentAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";
import { DOCUMENT_CATEGORIES } from "@/lib/documents/constants";

export function UploadForm({ parcels }: { parcels: { id: string; khesra_number: string }[] }) {
  const [state, formAction] = useActionState(uploadDocumentAction, { error: null });
  return (
    <form action={formAction} encType="multipart/form-data" className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="File" name="file" required hint="PDF, JPEG, PNG, WEBP or TIFF, up to 25 MB.">
        <input id="file" name="file" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp,image/tiff" className="mt-1 w-full text-sm" />
      </Field>
      <Field label="Category" name="category" required>
        <Select id="category" name="category" required defaultValue="khatiyan">
          {DOCUMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.replaceAll("_", " ")}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Document number" name="documentNumber" hint="Optional">
        <TextInput id="documentNumber" name="documentNumber" />
      </Field>
      <Field label="Document date" name="documentDate" hint="Optional">
        <TextInput id="documentDate" name="documentDate" type="date" />
      </Field>
      <Field label="Issuing authority" name="issuingAuthority" hint="Optional">
        <TextInput id="issuingAuthority" name="issuingAuthority" />
      </Field>
      <Field label="Language" name="language" hint="Optional">
        <Select id="language" name="language" defaultValue="">
          <option value="">Unknown</option>
          <option value="hi">Hindi</option>
          <option value="en">English</option>
          <option value="mixed">Mixed</option>
        </Select>
      </Field>
      <Field label="Link to plot" name="linkEntityId" hint="Optional">
        <Select
          id="linkEntityId"
          name="linkEntityId"
          defaultValue=""
          onChange={(e) => {
            const hidden = e.currentTarget.form?.elements.namedItem("linkEntityType") as HTMLInputElement | null;
            if (hidden) hidden.value = e.currentTarget.value ? "land_parcel" : "";
          }}
        >
          <option value="">Not linked</option>
          {parcels.map((p) => (
            <option key={p.id} value={p.id}>
              {p.khesra_number}
            </option>
          ))}
        </Select>
      </Field>
      <input type="hidden" name="linkEntityType" defaultValue="" />
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Upload</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
