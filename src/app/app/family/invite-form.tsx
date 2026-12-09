"use client";

import { useActionState } from "react";
import { inviteMemberAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function InviteForm() {
  const [state, formAction] = useActionState(inviteMemberAction, { error: null });

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="min-w-[220px]">
        <Field label="Invite by email" name="email" required hint="They must already have an account (ask them to sign up first).">
          <TextInput id="email" name="email" type="email" required placeholder="name@example.com" />
        </Field>
      </div>
      <div className="min-w-[160px]">
        <Field label="Role" name="role" required>
          <Select id="role" name="role" defaultValue="family_viewer">
            <option value="family_admin">family_admin</option>
            <option value="family_editor">family_editor</option>
            <option value="family_viewer">family_viewer</option>
          </Select>
        </Field>
      </div>
      <SubmitButton>Send invite</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}
