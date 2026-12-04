"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AttendanceGrid({
  students,
  statuses,
  existingMarks,
  onSave,
}: {
  students: { id: string; fullName: string; admissionNumber: string }[];
  statuses: { id: string; name: string }[];
  existingMarks: Record<string, string>;
  onSave: (formData: FormData) => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          try {
            await onSave(formData);
            toast.success("Attendance saved.");
          } catch {
            toast.error("Could not save attendance.");
          }
        });
      }}
    >
      <div className="flex flex-col divide-y rounded-md border">
        {students.map((student) => (
          <div key={student.id} className="flex items-center justify-between gap-4 p-2">
            <div className="text-sm">
              <p className="font-medium">{student.fullName}</p>
              <p className="text-xs text-muted-foreground">{student.admissionNumber}</p>
            </div>
            <Select name={`status_${student.id}`} defaultValue={existingMarks[student.id]}>
              <SelectTrigger size="sm" className="w-36">
                <SelectValue placeholder="Not marked" />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      <div>
        <Button type="submit" disabled={pending} size="sm">
          {pending ? "Saving..." : "Save attendance"}
        </Button>
      </div>
    </form>
  );
}
