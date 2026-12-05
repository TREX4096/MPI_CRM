"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function GradeSubmissionForm({
  defaultMarks,
  defaultFeedback,
  onGrade,
}: {
  defaultMarks?: string;
  defaultFeedback?: string;
  onGrade: (formData: FormData) => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      className="flex items-end gap-2"
      action={(formData) => {
        startTransition(async () => {
          try {
            await onGrade(formData);
            toast.success("Grade saved.");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not save grade.");
          }
        });
      }}
    >
      <Input
        name="marksObtained"
        type="number"
        step="0.01"
        min={0}
        defaultValue={defaultMarks}
        placeholder="Marks"
        className="w-24"
      />
      <Input name="feedback" defaultValue={defaultFeedback} placeholder="Feedback" className="w-48" />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </Button>
    </form>
  );
}
