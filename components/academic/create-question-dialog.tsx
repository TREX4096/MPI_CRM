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
import {
  createQuestion,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/assessments/[id]/actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";
import { BLOOM_LEVEL_VALUES } from "@/lib/validations/outcome";

const initialState: SimpleFormState = { status: "idle" };

export function CreateQuestionDialog({ assessmentId }: { assessmentId: string }) {
  const [open, setOpen] = useState(false);
  const boundAction = createQuestion.bind(null, assessmentId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Question added.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus />
        Add question
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Add question</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="code">Code</Label>
                <Input id="code" name="code" placeholder="e.g. Q1" required />
                {fieldErrors.code?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="maxMarks">Max marks</Label>
                <Input id="maxMarks" name="maxMarks" placeholder="e.g. 5" required />
                {fieldErrors.maxMarks?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="text">Question text</Label>
              <Textarea id="text" name="text" rows={3} required />
              {fieldErrors.text?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="questionType">Type (optional)</Label>
                <Input id="questionType" name="questionType" placeholder="e.g. Descriptive" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="bloomLevel">Bloom&apos;s level (optional)</Label>
                <Select name="bloomLevel">
                  <SelectTrigger id="bloomLevel" className="w-full">
                    <SelectValue placeholder="Not set" />
                  </SelectTrigger>
                  <SelectContent>
                    {BLOOM_LEVEL_VALUES.map((level) => (
                      <SelectItem key={level} value={level}>
                        {level[0] + level.slice(1).toLowerCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Adding..." : "Add question"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
