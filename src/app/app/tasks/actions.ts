"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireEditorContext } from "@/lib/family/guard";

export type ActionResult = { error: string | null };

const schema = z.object({
  title: z.string().trim().min(1).max(300),
  description: z.string().trim().max(2000).optional(),
  dueDate: z.string().trim().max(20).optional(),
  priority: z.enum(["low", "normal", "high"]),
});

export async function addTaskAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = schema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    dueDate: formData.get("dueDate") || undefined,
    priority: formData.get("priority") ?? "normal",
  });
  if (!parsed.success) return { error: "Enter a task title." };

  const { supabase, current, user } = await requireEditorContext();
  const { error } = await supabase.from("tasks").insert({
    family_id: current.familyId,
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    due_date: parsed.data.dueDate ?? null,
    priority: parsed.data.priority,
    created_by: user.id,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/tasks");
  return { error: null };
}

const statusSchema = z.object({ id: z.string().uuid(), status: z.enum(["open", "in_progress", "done", "cancelled"]) });

export async function updateTaskStatusAction(formData: FormData) {
  const parsed = statusSchema.safeParse({ id: formData.get("id"), status: formData.get("status") });
  if (!parsed.success) return;

  const { supabase, current } = await requireEditorContext();
  await supabase.from("tasks").update({ status: parsed.data.status }).eq("id", parsed.data.id).eq("family_id", current.familyId);

  revalidatePath("/app/tasks");
}
