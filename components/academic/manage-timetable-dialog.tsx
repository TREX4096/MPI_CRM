"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createTimetableEntry, deleteTimetableEntry } from "@/app/(dashboard)/academic/semesters/[id]/timetable-actions";
import type { SimpleFormState } from "@/app/(dashboard)/academic/subjects/[id]/outcomes-actions";
import { DAY_LABELS } from "@/lib/validations/timetable";
import { RunActionButton } from "@/components/academic/run-action-button";

const initialState: SimpleFormState = { status: "idle" };

export function ManageTimetableDialog({
  semesterId,
  sectionId,
  sectionName,
  subjects,
  entries,
}: {
  semesterId: string;
  sectionId: string;
  sectionName: string;
  subjects: { id: string; code: string; name: string }[];
  entries: { id: string; dayOfWeek: number; startTime: string; endTime: string; subjectCode: string }[];
}) {
  const [open, setOpen] = useState(false);
  const boundAction = createTimetableEntry.bind(null, semesterId, sectionId);
  const [state, action, pending] = useActionState(boundAction, initialState);
  const fieldErrors = state.status === "error" ? state.fieldErrors : {};

  useEffect(() => {
    if (state.status === "success") {
      toast.success("Timetable entry added.");
    } else if (state.status === "error" && state.formError) {
      toast.error(state.formError);
    }
  }, [state]);

  const sortedEntries = [...entries].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <CalendarClock />
        Timetable
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Timetable — Section {sectionName}</DialogTitle>
        </DialogHeader>

        {sortedEntries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No timetable entries yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Day</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedEntries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{DAY_LABELS[entry.dayOfWeek]}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {entry.startTime}–{entry.endTime}
                  </TableCell>
                  <TableCell>{entry.subjectCode}</TableCell>
                  <TableCell>
                    <RunActionButton
                      label="Remove"
                      size="sm"
                      variant="outline"
                      successMessage="Entry removed."
                      onRun={deleteTimetableEntry.bind(null, semesterId, entry.id)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <form action={action} className="flex flex-col gap-3 border-t pt-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="dayOfWeek">Day</Label>
              <Select name="dayOfWeek" defaultValue="1">
                <SelectTrigger id="dayOfWeek" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAY_LABELS.map((label, index) => (
                    <SelectItem key={label} value={String(index)}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="subjectId">Subject</Label>
              <Select name="subjectId">
                <SelectTrigger id="subjectId" className="w-full">
                  <SelectValue placeholder="Choose a subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.subjectId?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="startTime">Start time</Label>
              <Input id="startTime" name="startTime" type="time" required />
              {fieldErrors.startTime?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="endTime">End time</Label>
              <Input id="endTime" name="endTime" type="time" required />
              {fieldErrors.endTime?.map((m) => (
                <p key={m} className="text-xs text-destructive">
                  {m}
                </p>
              ))}
            </div>
          </div>
          <Button type="submit" size="sm" disabled={pending} className="self-start">
            <Plus />
            {pending ? "Adding..." : "Add entry"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
