"use client";

import { useActionState } from "react";
import { addTaskAction, updateTaskStatusAction } from "./actions";
import { Field, Select, TextInput } from "@/components/ui/field";
import { SubmitButton, FormError } from "@/components/ui/submit-button";

export function TaskForm() {
  const [state, formAction] = useActionState(addTaskAction, { error: null });
  return (
    <form action={formAction} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Title" name="title" required>
        <TextInput id="title" name="title" required />
      </Field>
      <Field label="Due date" name="dueDate" hint="Optional">
        <TextInput id="dueDate" name="dueDate" type="date" />
      </Field>
      <Field label="Priority" name="priority" required>
        <Select id="priority" name="priority" required defaultValue="normal">
          <option value="low">low</option>
          <option value="normal">normal</option>
          <option value="high">high</option>
        </Select>
      </Field>
      <div className="col-span-full flex items-center gap-3">
        <SubmitButton>Add task</SubmitButton>
        <FormError message={state.error} />
      </div>
    </form>
  );
}

export function TaskStatusForm({ id, status }: { id: string; status: string }) {
  return (
    <form action={updateTaskStatusAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <select name="status" defaultValue={status} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="rounded-md border border-slate-300 px-2 py-1 text-xs">
        <option value="open">open</option>
        <option value="in_progress">in progress</option>
        <option value="done">done</option>
        <option value="cancelled">cancelled</option>
      </select>
    </form>
  );
}
