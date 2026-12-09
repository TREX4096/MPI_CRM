import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable } from "@/components/ui/data-table";
import { TaskForm, TaskStatusForm } from "./task-form";

export default async function TasksPage() {
  const { supabase, current, user } = await requireFamilyContext();

  const [{ data: tasks }, { data: notifications }] = await Promise.all([
    supabase.from("tasks").select("id, title, due_date, status, priority").eq("family_id", current.familyId).order("due_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("notifications")
      .select("id, title, body, created_at, read_at")
      .eq("family_id", current.familyId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader title="Tasks & Alerts" />
      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Tasks</h2>
        <div className="mb-3">
          <TaskForm />
        </div>
        <DataTable
          rows={tasks ?? []}
          emptyMessage="No tasks yet."
          columns={[
            { header: "Title", cell: (t) => t.title },
            { header: "Due", cell: (t) => t.due_date ?? "—" },
            { header: "Priority", cell: (t) => t.priority },
            { header: "Status", cell: (t) => <TaskStatusForm id={t.id} status={t.status} /> },
          ]}
        />
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Your notifications</h2>
        <DataTable
          rows={notifications ?? []}
          emptyMessage="No notifications yet."
          columns={[
            { header: "Title", cell: (n) => n.title },
            { header: "When", cell: (n) => new Date(n.created_at).toLocaleString() },
            { header: "Read", cell: (n) => (n.read_at ? "yes" : "no") },
          ]}
        />
      </section>
    </div>
  );
}
