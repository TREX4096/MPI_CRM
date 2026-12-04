"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Link2 } from "lucide-react";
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
import {
  mapQuestionToOutcome,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/assessments/[id]/actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: SimpleFormState = { status: "idle" };

export function MapQuestionOutcomeDialog({
  assessmentId,
  questionId,
  courseOutcomes,
}: {
  assessmentId: string;
  questionId: string;
  courseOutcomes: { id: string; code: string }[];
}) {
  const [open, setOpen] = useState(false);
  const boundAction = mapQuestionToOutcome.bind(null, assessmentId, questionId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Mapped to CO.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="ghost" disabled={courseOutcomes.length === 0} />}>
        <Link2 />
        Map to CO
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Map question to course outcome</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="courseOutcomeId">Course outcome</Label>
              <Select name="courseOutcomeId">
                <SelectTrigger id="courseOutcomeId" className="w-full">
                  <SelectValue placeholder="Choose a CO" />
                </SelectTrigger>
                <SelectContent>
                  {courseOutcomes.map((co) => (
                    <SelectItem key={co.id} value={co.id}>
                      {co.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.courseOutcomeId?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="allocatedMarks">Allocated marks</Label>
              <Input id="allocatedMarks" name="allocatedMarks" placeholder="e.g. 5" required />
              {fieldErrors.allocatedMarks?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Mapping..." : "Map"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
