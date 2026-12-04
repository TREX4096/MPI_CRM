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
  createCourseOutcome,
  type SimpleFormState,
} from "@/app/(dashboard)/academic/subjects/[id]/outcomes-actions";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";
import { BLOOM_LEVEL_VALUES } from "@/lib/validations/outcome";

const initialState: SimpleFormState = { status: "idle" };

export function CreateCourseOutcomeDialog({ subjectId }: { subjectId: string }) {
  const [open, setOpen] = useState(false);
  const boundAction = createCourseOutcome.bind(null, subjectId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Course outcome created.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus />
        Add CO
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <DialogHeader>
            <DialogTitle>Add course outcome</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="code">Code</Label>
              <Input id="code" name="code" placeholder="e.g. CO1" required />
              {fieldErrors.code?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" rows={4} required />
              {fieldErrors.description?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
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
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : "Create CO"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
