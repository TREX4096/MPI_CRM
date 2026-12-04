"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  assignFacultyToOffering,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/offerings/[id]/actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: SimpleFormState = { status: "idle" };

export function AssignFacultyDialog({
  offeringId,
  faculty,
}: {
  offeringId: string;
  faculty: { id: string; fullName: string }[];
}) {
  const [open, setOpen] = useState(false);
  const boundAction = assignFacultyToOffering.bind(null, offeringId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Faculty assigned.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" disabled={faculty.length === 0} />}>
        <Plus />
        Assign faculty
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Assign faculty</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-4">
            <Label htmlFor="facultyId">Faculty member</Label>
            <Select name="facultyId">
              <SelectTrigger id="facultyId" className="w-full">
                <SelectValue placeholder="Choose a faculty member" />
              </SelectTrigger>
              <SelectContent>
                {faculty.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.facultyId?.map((m) => (
              <p key={m} className="text-xs text-destructive">
                {m}
              </p>
            ))}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Assigning..." : "Assign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
