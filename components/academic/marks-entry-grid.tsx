"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AssessmentParticipationStatus as ParticipationStatus } from "@/lib/generated/prisma/enums";

type RowState = {
  status: ParticipationStatus;
  questionMarks: Record<string, string>;
};

const STATUS_OPTIONS: { value: ParticipationStatus; label: string }[] = [
  { value: "PRESENT", label: "Present" },
  { value: "ABSENT", label: "Absent" },
  { value: "EXEMPTED", label: "Exempted" },
  { value: "NOT_ASSESSED", label: "Not assessed" },
];

export function MarksEntryGrid({
  students,
  questions,
  existing,
  isPublished,
  onSave,
}: {
  students: { id: string; fullName: string; admissionNumber: string }[];
  questions: { id: string; code: string; maxMarks: string }[];
  existing: Record<string, { status: ParticipationStatus; marks: Record<string, string> }>;
  isPublished: boolean;
  onSave: (
    rows: { studentId: string; status: ParticipationStatus; questionMarks: Record<string, string> }[],
    correctionReason?: string,
  ) => Promise<void>;
}) {
  const [rows, setRows] = useState<Record<string, RowState>>(() => {
    const initial: Record<string, RowState> = {};
    for (const student of students) {
      initial[student.id] = {
        status: existing[student.id]?.status ?? "PRESENT",
        questionMarks: { ...(existing[student.id]?.marks ?? {}) },
      };
    }
    return initial;
  });
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  function setMark(studentId: string, questionId: string, value: string) {
    setRows((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        questionMarks: { ...prev[studentId].questionMarks, [questionId]: value },
      },
    }));
  }

  function setStatus(studentId: string, status: ParticipationStatus) {
    setRows((prev) => ({ ...prev, [studentId]: { ...prev[studentId], status } }));
  }

  function totalFor(studentId: string) {
    return Object.values(rows[studentId]?.questionMarks ?? {})
      .filter((v) => v !== "")
      .reduce((sum, v) => sum + (Number(v) || 0), 0);
  }

  function handleSave() {
    if (isPublished && !reason.trim()) {
      toast.error("This assessment is published. Enter a reason for the correction.");
      return;
    }
    const payload = students.map((student) => ({
      studentId: student.id,
      status: rows[student.id].status,
      questionMarks: rows[student.id].questionMarks,
    }));
    startTransition(async () => {
      try {
        await onSave(payload, isPublished ? reason : undefined);
        toast.success("Marks saved.");
        setReason("");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save marks.");
      }
    });
  }

  if (questions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Add questions first before entering marks.</p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border bg-muted/50 p-2 text-left font-medium">Student</th>
              {questions.map((q) => (
                <th key={q.id} className="border bg-muted/50 p-2 text-center font-medium">
                  {q.code}
                  <span className="block text-xs font-normal text-muted-foreground">
                    /{q.maxMarks}
                  </span>
                </th>
              ))}
              <th className="border bg-muted/50 p-2 text-center font-medium">Total</th>
              <th className="border bg-muted/50 p-2 text-center font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id}>
                <th className="border p-2 text-left font-medium whitespace-nowrap">
                  {student.fullName}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {student.admissionNumber}
                  </span>
                </th>
                {questions.map((q) => (
                  <td key={q.id} className="border p-1">
                    <Input
                      className="w-16 text-center"
                      value={rows[student.id]?.questionMarks[q.id] ?? ""}
                      onChange={(e) => setMark(student.id, q.id, e.target.value)}
                      inputMode="decimal"
                    />
                  </td>
                ))}
                <td className="border p-2 text-center font-medium">{totalFor(student.id)}</td>
                <td className="border p-1">
                  <Select
                    value={rows[student.id]?.status}
                    onValueChange={(v) => setStatus(student.id, v as ParticipationStatus)}
                  >
                    <SelectTrigger size="sm" className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isPublished ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="correction-reason">
            Reason for correction (required — this assessment is published)
          </Label>
          <Textarea
            id="correction-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
          />
        </div>
      ) : null}

      <div>
        <Button onClick={handleSave} disabled={pending}>
          {pending ? "Saving..." : "Save marks"}
        </Button>
      </div>
    </div>
  );
}
