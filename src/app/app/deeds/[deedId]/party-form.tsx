"use client";

import { useActionState } from "react";
import { addDeedPartyAction, linkDeedParcelAction } from "../actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

const PARTY_ROLES = ["seller", "purchaser", "donor", "donee", "testator", "beneficiary", "witness", "other"];

export function PartyForm({ deedId, people }: { deedId: string; people: { id: string; full_name: string }[] }) {
  const [state, formAction] = useActionState(addDeedPartyAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <input type="hidden" name="deedId" value={deedId} />
      <div className="min-w-[160px]">
        <Field label="Role" name="partyRole" required>
          <Select id="partyRole" name="partyRole" required defaultValue="seller">
            {PARTY_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="min-w-[220px]">
        <Field label="Name as recorded" name="personNameAsRecorded" required>
          <TextInput id="personNameAsRecorded" name="personNameAsRecorded" required />
        </Field>
      </div>
      <div className="min-w-[200px]">
        <Field label="Matches family person" name="familyPersonId" hint="Optional — only if you're confident it's the same person.">
          <Select id="familyPersonId" name="familyPersonId" defaultValue="">
            <option value="">Not linked</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <SubmitButton>Add party</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}

export function LinkParcelForm({ deedId, parcels }: { deedId: string; parcels: { id: string; khesra_number: string }[] }) {
  const [state, formAction] = useActionState(linkDeedParcelAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <input type="hidden" name="deedId" value={deedId} />
      <div className="min-w-[200px]">
        <Field label="Plot (Khesra)" name="parcelId" required>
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
      </div>
      <div className="w-24">
        <Field label="Share num." name="shareNumerator" hint="Optional">
          <TextInput id="shareNumerator" name="shareNumerator" type="number" min="0" />
        </Field>
      </div>
      <div className="w-24">
        <Field label="Share den." name="shareDenominator" hint="Optional">
          <TextInput id="shareDenominator" name="shareDenominator" type="number" min="0" />
        </Field>
      </div>
      <SubmitButton>Link plot</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}
