"use client";

import { useActionState } from "react";
import { addOwnershipInterestAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function OwnershipForm({
  parcels,
  people,
  deeds,
}: {
  parcels: { id: string; khesra_number: string }[];
  people: { id: string; full_name: string }[];
  deeds: { id: string; deed_number: string | null }[];
}) {
  const [state, formAction] = useActionState(addOwnershipInterestAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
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
      <Field label="Family person" name="familyPersonId" required>
        <Select id="familyPersonId" name="familyPersonId" required defaultValue="">
          <option value="" disabled>
            Choose…
          </option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Share num." name="shareNumerator" hint="Optional if unknown">
        <TextInput id="shareNumerator" name="shareNumerator" type="number" min="0" />
      </Field>
      <Field label="Share den." name="shareDenominator" hint="Optional if unknown">
        <TextInput id="shareDenominator" name="shareDenominator" type="number" min="0" />
      </Field>
      <Field label="Interest type" name="interestType" required>
        <Select id="interestType" name="interestType" required defaultValue="undivided_share">
          <option value="undivided_share">undivided share</option>
          <option value="demarcated_portion">demarcated portion</option>
          <option value="full">full</option>
          <option value="unknown">unknown</option>
        </Select>
      </Field>
      <Field label="Acquisition type" name="acquisitionType" required>
        <Select id="acquisitionType" name="acquisitionType" required defaultValue="inheritance">
          {["purchase", "inheritance", "gift", "partition", "exchange", "court_decree", "settlement", "other", "unknown"].map((t) => (
            <option key={t} value={t}>
              {t.replaceAll("_", " ")}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Valid from" name="validFrom" hint="Optional">
        <TextInput id="validFrom" name="validFrom" type="date" />
      </Field>
      <Field label="Source deed" name="sourceDeedId" hint="Optional">
        <Select id="sourceDeedId" name="sourceDeedId" defaultValue="">
          <option value="">None</option>
          {deeds.map((d) => (
            <option key={d.id} value={d.id}>
              {d.deed_number ?? d.id.slice(0, 8)}
            </option>
          ))}
        </Select>
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add ownership interest</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}
