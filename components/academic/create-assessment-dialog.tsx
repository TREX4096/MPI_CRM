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
import {
  createAssessment,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/offerings/[id]/assessment-actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: SimpleFormState = { status: "idle" };

export function CreateAssessmentDialog({
  offeringId,
  categories,
}: {
  offeringId: string;
  categories: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const boundAction = createAssessment.bind(null, offeringId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Assessment created.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" disabled={categories.length === 0} />}>
        <Plus />
        Add assessment
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Add assessment</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" placeholder="e.g. Internal Exam 1" required />
              {fieldErrors.name?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="categoryId">Category</Label>
              <Select name="categoryId">
                <SelectTrigger id="categoryId" className="w-full">
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.categoryId?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="maxMarks">Max marks</Label>
                <Input id="maxMarks" name="maxMarks" placeholder="e.g. 20" required />
                {fieldErrors.maxMarks?.map((m) => (
                  <p key={m} className="text-xs text-destructive">
                    {m}
                  </p>
                ))}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="passingMarks">Passing marks</Label>
                <Input id="passingMarks" name="passingMarks" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="weightagePercent">Weightage %</Label>
                <Input id="weightagePercent" name="weightagePercent" placeholder="e.g. 20" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="assessmentDate">Date</Label>
                <Input id="assessmentDate" name="assessmentDate" type="date" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create assessment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
