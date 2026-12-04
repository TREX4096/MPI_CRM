"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  saveInstitutionProfile,
  type InstitutionFormState,
} from "@/app/(dashboard)/settings/institution/actions";

type InstitutionRecord = {
  legalName: string;
  shortName: string;
  websiteUrl: string | null;
  affiliation: string | null;
  approvalBody: string | null;
  address: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  establishedYear: number | null;
} | null;

const initialState: InstitutionFormState = { status: "idle" };

function Field({
  id,
  label,
  defaultValue,
  errors,
  type = "text",
}: {
  id: string;
  label: string;
  defaultValue?: string;
  errors?: string[];
  type?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} type={type} defaultValue={defaultValue ?? ""} />
      {errors?.map((message) => (
        <p key={message} className="text-xs text-destructive">
          {message}
        </p>
      ))}
    </div>
  );
}

export function InstitutionForm({ institution }: { institution: InstitutionRecord }) {
  const [state, action, pending] = useActionState(saveInstitutionProfile, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Institution profile saved.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field
          id="legalName"
          label="Legal name"
          defaultValue={institution?.legalName}
          errors={fieldErrors.legalName}
        />
        <Field
          id="shortName"
          label="Short name"
          defaultValue={institution?.shortName}
          errors={fieldErrors.shortName}
        />
        <Field
          id="websiteUrl"
          label="Website URL"
          defaultValue={institution?.websiteUrl ?? ""}
          errors={fieldErrors.websiteUrl}
        />
        <Field
          id="affiliation"
          label="Affiliation"
          defaultValue={institution?.affiliation ?? ""}
          errors={fieldErrors.affiliation}
        />
        <Field
          id="approvalBody"
          label="Approval body"
          defaultValue={institution?.approvalBody ?? ""}
          errors={fieldErrors.approvalBody}
        />
        <Field
          id="establishedYear"
          label="Established year"
          defaultValue={institution?.establishedYear?.toString() ?? ""}
          errors={fieldErrors.establishedYear}
        />
        <Field
          id="contactEmail"
          label="Contact email"
          type="email"
          defaultValue={institution?.contactEmail ?? ""}
          errors={fieldErrors.contactEmail}
        />
        <Field
          id="contactPhone"
          label="Contact phone"
          defaultValue={institution?.contactPhone ?? ""}
          errors={fieldErrors.contactPhone}
        />
      </div>
      <Field
        id="address"
        label="Address"
        defaultValue={institution?.address ?? ""}
        errors={fieldErrors.address}
      />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save institution profile"}
        </Button>
      </div>
    </form>
  );
}
