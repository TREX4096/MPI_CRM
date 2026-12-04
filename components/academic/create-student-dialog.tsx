"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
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
import { createStudent, type SimpleFormState } from "@/app/(dashboard)/academic/students/actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: SimpleFormState = { status: "idle" };

export function CreateStudentDialog({
  programmes,
}: {
  programmes: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createStudent, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Student record created.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button disabled={programmes.length === 0} />}>
        <Plus />
        Add student
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Add student</DialogTitle>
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
              <Label htmlFor="programmeId">Programme</Label>
              <Select name="programmeId">
                <SelectTrigger id="programmeId" className="w-full">
                  <SelectValue placeholder="Choose a programme" />
                </SelectTrigger>
                <SelectContent>
                  {programmes.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.programmeId?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="admissionNumber">Admission no.</Label>
                <Input id="admissionNumber" name="admissionNumber" required />
                {fieldErrors.admissionNumber?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="rollNumber">Roll no.</Label>
                <Input id="rollNumber" name="rollNumber" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="admissionYear">Admission year</Label>
                <Input id="admissionYear" name="admissionYear" placeholder="e.g. 2026" />
                {fieldErrors.admissionYear?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" />
                {fieldErrors.email?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
