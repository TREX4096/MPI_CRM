"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { createFeedbackForm } from "@/app/(dashboard)/academic/programmes/[id]/feedback-actions";
import type { SimpleFormState } from "@/app/(dashboard)/academic/subjects/[id]/outcomes-actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: SimpleFormState = { status: "idle" };

export function CreateFeedbackFormDialog({
  programmeId,
  programmeOutcomes,
  programmeSpecificOutcomes,
}: {
  programmeId: string;
  programmeOutcomes: { id: string; code: string }[];
  programmeSpecificOutcomes: { id: string; code: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<"NONE" | "PO" | "PSO">("NONE");
  const boundAction = createFeedbackForm.bind(null, programmeId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Feedback form created.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  const outcomeOptions = target === "PO" ? programmeOutcomes : programmeSpecificOutcomes;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus />
        New feedback form
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Create a feedback / survey form</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" placeholder="e.g. Course Exit Survey" required />
              {fieldErrors.title?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea id="description" name="description" rows={2} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="target">Indirect evidence for</Label>
              <Select name="target" value={target} onValueChange={(v) => setTarget(v as typeof target)}>
                <SelectTrigger id="target" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">General feedback (not used in attainment)</SelectItem>
                  <SelectItem value="PO">A Programme Outcome</SelectItem>
                  <SelectItem value="PSO">A Programme Specific Outcome</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {target !== "NONE" ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="outcomeId">{target}</Label>
                <Select name="outcomeId">
                  <SelectTrigger id="outcomeId" className="w-full">
                    <SelectValue placeholder={`Pick a ${target}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {outcomeOptions.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create form"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
