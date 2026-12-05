"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Upload, Download } from "lucide-react";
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
import type { ImportResult } from "@/lib/import/types";
import { useCloseDialogOnSuccess } from "@/lib/hooks/use-close-dialog-on-success";

const initialState: ImportResult = { status: "idle" };

export function ImportCsvDialog({
  label,
  templateHref,
  action,
}: {
  label: string;
  templateHref: string;
  action: (prevState: ImportResult, formData: FormData) => Promise<ImportResult>;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, initialState);

  useCloseDialogOnSuccess(state.status, setOpen);

  useEffect(() => {
    if (state.status === "success") {
      toast.success(`Imported ${state.created} record${state.created === 1 ? "" : "s"}.`);
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <Upload />
        {label}
      </DialogTrigger>
      <DialogContent>
        <form action={formAction}>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-4">
            <Button size="sm" variant="outline" render={<a href={templateHref} />} className="self-start">
              <Download />
              Download template
            </Button>
            <div className="flex flex-col gap-2">
              <Label htmlFor="file">CSV file</Label>
              <Input id="file" name="file" type="file" accept=".csv,text/csv" required />
            </div>
            {state.status === "error" && state.rowErrors.length > 0 ? (
              <div className="max-h-48 overflow-y-auto rounded-md border p-2">
                <p className="mb-1 text-xs font-medium text-destructive">
                  {state.rowErrors.length} row{state.rowErrors.length === 1 ? "" : "s"} could not be
                  imported — nothing was imported. Fix these and try again:
                </p>
                <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
                  {state.rowErrors.map((re) => (
                    <li key={re.row}>
                      Row {re.row}: {re.messages.join(" ")}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Importing..." : "Import"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
