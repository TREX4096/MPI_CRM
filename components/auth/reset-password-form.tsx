"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { resetPassword, type ResetPasswordState } from "@/app/(auth)/reset-password/actions";

const initialState: ResetPasswordState = { status: "idle" };

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPassword, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} className="flex flex-col gap-5">
      {state.status === "error" && state.formError ? (
        <Alert variant="destructive">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">New password</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
        {fieldErrors.password?.map((m) => (
          <p key={m} className="text-xs text-destructive">
            {m}
          </p>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
        {fieldErrors.confirmPassword?.map((m) => (
          <p key={m} className="text-xs text-destructive">
            {m}
          </p>
        ))}
      </div>

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving..." : "Set new password"}
      </Button>
    </form>
  );
}
