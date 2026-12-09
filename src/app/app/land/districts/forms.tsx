"use client";

import { useActionState } from "react";
import { addAnchalAction, addDistrictAction, addHalkaAction, addSubdivisionAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function AddDistrictForm() {
  const [state, formAction] = useActionState(addDistrictAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[200px]">
        <Field label="District name" name="name" required>
          <TextInput id="name" name="name" required />
        </Field>
      </div>
      <SubmitButton>Add district</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}

export function AddSubdivisionForm({ districts }: { districts: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(addSubdivisionAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[180px]">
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
      </div>
      <div className="min-w-[200px]">
        <Field label="Subdivision name" name="name" required>
          <TextInput id="name" name="name" required />
        </Field>
      </div>
      <SubmitButton>Add subdivision</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}

export function AddAnchalForm({
  districts,
  subdivisions,
}: {
  districts: { id: string; name: string }[];
  subdivisions: { id: string; name: string; district_id: string }[];
}) {
  const [state, formAction] = useActionState(addAnchalAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[180px]">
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
      </div>
      <div className="min-w-[180px]">
        <Field label="Subdivision" name="subdivisionId" hint="Optional">
          <Select id="subdivisionId" name="subdivisionId" defaultValue="">
            <option value="">Unknown / not set</option>
            {subdivisions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="min-w-[200px]">
        <Field label="Anchal name" name="name" required>
          <TextInput id="name" name="name" required />
        </Field>
      </div>
      <SubmitButton>Add Anchal</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}

export function AddHalkaForm({ anchals }: { anchals: { id: string; name: string }[] }) {
  const [state, formAction] = useActionState(addHalkaAction, { error: null });
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <div className="min-w-[180px]">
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
      </div>
      <div className="min-w-[200px]">
        <Field label="Halka name" name="name" required>
          <TextInput id="name" name="name" required />
        </Field>
      </div>
      <SubmitButton>Add Halka</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}
