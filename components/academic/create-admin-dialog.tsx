"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createAdminUser, type CreateAdminState } from "@/app/(dashboard)/users/actions";
import { UserPlus, KeyRound } from "lucide-react";

const initialState: CreateAdminState = { status: "idle" };

export function CreateAdminDialog({ roles }: { roles: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createAdminUser, initialState);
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
      <DialogTrigger render={<Button />}>
        <UserPlus />
        Add administrator
      </DialogTrigger>
      <DialogContent>
        {state.status === "success" ? (
          <>
            <DialogHeader>
              <DialogTitle>Administrator created</DialogTitle>
              <DialogDescription>
                Share this temporary password with {state.email} through a secure channel. It is
                shown only once and is not stored anywhere.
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
              <Button
                onClick={() => {
                  setOpen(false);
                }}
              >
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form action={action}>
            <DialogHeader>
              <DialogTitle>Add administrator</DialogTitle>
              <DialogDescription>
                Creates a Supabase-authenticated account with the selected role. There is no
                public sign-up — every account is admin-created (PLAN.md 26.1).
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4 py-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" name="fullName" required />
                {fieldErrors.fullName?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required />
                {fieldErrors.email?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="roleId">Role</Label>
                <Select name="roleId">
                  <SelectTrigger id="roleId" className="w-full">
                    <SelectValue placeholder="Choose a role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.roleId?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Creating..." : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
