"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type LoginState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: Record<string, string[]>; formError?: string }
  | { status: "success"; email: string; temporaryPassword: string };

export function CreateLoginDialog({
  recordId,
  defaultEmail,
  action,
}: {
  recordId: string;
  defaultEmail?: string | null;
  action: (
    recordId: string,
    prevState: LoginState,
    formData: FormData,
  ) => Promise<LoginState>;
}) {
  const [open, setOpen] = useState(false);
  const boundAction = action.bind(null, recordId);
  const [state, formAction, pending] = useActionState(boundAction, { status: "idle" } as LoginState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <KeyRound />
        Create login
      </DialogTrigger>
      <DialogContent>
        {state.status === "success" ? (
          <>
            <DialogHeader>
              <DialogTitle>Login created</DialogTitle>
              <DialogDescription>
                Share this temporary password with {state.email} through a secure channel. It is
                shown only once.
              </DialogDescription>
            </DialogHeader>
            <Alert>
              <KeyRound />
              <AlertTitle className="font-mono text-sm">{state.temporaryPassword}</AlertTitle>
              <AlertDescription>
                Ask them to sign in and change this password as soon as possible.
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <form action={formAction}>
            <DialogHeader>
              <DialogTitle>Create login</DialogTitle>
              <DialogDescription>
                Creates a Supabase-authenticated account linked to this record. No public
                sign-up — every account is admin-created (PLAN.md 26.1).
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2 py-4">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={defaultEmail ?? ""} required />
              {fieldErrors.email?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Creating..." : "Create login"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
