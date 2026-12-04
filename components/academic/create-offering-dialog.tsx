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
  createSubjectOffering,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/subjects/[id]/actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: SimpleFormState = { status: "idle" };

export function CreateOfferingDialog({
  subjectId,
  sessions,
  sections,
}: {
  subjectId: string;
  sessions: { id: string; label: string }[];
  sections: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const boundAction = createSubjectOffering.bind(null, subjectId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Offering created.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" disabled={sessions.length === 0} />}>
        <Plus />
        Add offering
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Add offering</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="sessionId">Session</Label>
              <Select name="sessionId">
                <SelectTrigger id="sessionId" className="w-full">
                  <SelectValue placeholder="Choose a session" />
                </SelectTrigger>
                <SelectContent>
                  {sessions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.sessionId?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            {sections.length > 0 ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="sectionId">Section (optional)</Label>
                <Select name="sectionId">
                  <SelectTrigger id="sectionId" className="w-full">
                    <SelectValue placeholder="All sections" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create offering"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
