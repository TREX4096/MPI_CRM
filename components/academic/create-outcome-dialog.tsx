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
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";
import type { SimpleFormState } from "@/app/(dashboard)/academic/programmes/[id]/outcomes-actions";

export function CreateOutcomeDialog({
  kind,
  frameworkVersionId,
  action: createAction,
}: {
  kind: "PO" | "PSO";
  frameworkVersionId: string;
  action: (
    frameworkVersionId: string,
    prevState: SimpleFormState,
    formData: FormData,
  ) => Promise<SimpleFormState>;
}) {
  const [open, setOpen] = useState(false);
  const boundAction = createAction.bind(null, frameworkVersionId);
  const [state, action, pending] = useActionState(boundAction, { status: "idle" } as SimpleFormState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success(`${kind} created.`);
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state, kind]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <Plus />
        Add {kind}
      </DialogTrigger>
      <DialogContent>
        <form action={action}>
          <input type="hidden" name="frameworkVersionId" value={frameworkVersionId} />
          <DialogHeader>
            <DialogTitle>Add {kind}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${kind}-code`}>Code</Label>
              <Input id={`${kind}-code`} name="code" placeholder={`e.g. ${kind}1`} required />
              {fieldErrors.code?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${kind}-description`}>Description</Label>
              <Textarea id={`${kind}-description`} name="description" rows={4} required />
              {fieldErrors.description?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Creating..." : `Create ${kind}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
