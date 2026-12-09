import { requireFamilyContext } from "@/lib/family/context";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { InviteForm } from "./invite-form";
import { PersonForm } from "./person-form";
import { MemberRowActions } from "./member-row-actions";
import { acceptInviteAction } from "./actions";

export default async function FamilyPage() {
  const { supabase, current, memberships, user } = await requireFamilyContext();
  const isAdmin = current.role === "super_admin" || current.role === "family_admin";

  const { data: memberRows } = await supabase
    .from("family_memberships")
    .select("id, role, status, joined_at, user_id, profiles(display_name, email)")
    .eq("family_id", current.familyId)
    .order("created_at", { ascending: true });

  const { data: people } = await supabase
    .from("family_people")
    .select("id, full_name, name_hi, relationship_label, active_status")
    .eq("family_id", current.familyId)
    .order("full_name", { ascending: true });

  const myOtherInvites = memberships.filter((m) => m.status === "invited" && m.familyId !== current.familyId);

  return (
    <div className="space-y-10">
      <PageHeader title="Family & Access" description="Manage who can sign in and what they can do." />

      {myOtherInvites.length > 0 && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="mb-2 text-sm font-semibold text-amber-900">Your pending invites</h2>
          <ul className="space-y-2">
            {myOtherInvites.map((invite) => (
              <li key={invite.familyId} className="flex items-center justify-between text-sm text-amber-900">
                <span>{invite.familyName} — invited as {invite.role}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">User accounts &amp; roles</h2>
        {isAdmin && <div className="mb-4"><InviteForm /></div>}
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Name</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Email</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Role</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Status</th>
                {isAdmin && <th className="px-4 py-2 text-right font-medium text-slate-500">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(memberRows ?? []).map((m) => {
                const profile = m.profiles as { display_name: string | null; email: string | null } | null;
                const isSelf = m.user_id === user.id;
                return (
                  <tr key={m.id}>
                    <td className="px-4 py-2 text-slate-900">{profile?.display_name ?? "—"}</td>
                    <td className="px-4 py-2 text-slate-600">{profile?.email ?? "—"}</td>
                    <td className="px-4 py-2 text-slate-600">{m.role}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={m.status} />
                        {isSelf && m.status === "invited" && (
                          <form action={acceptInviteAction}>
                            <input type="hidden" name="membershipId" value={m.id} />
                            <button type="submit" className="text-xs text-blue-700 hover:underline">
                              Accept
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-2">
                        <MemberRowActions membershipId={m.id} role={m.role} status={m.status} isSelf={isSelf} />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Family people directory</h2>
        <p className="mb-3 text-xs text-slate-500">
          A family person is a real person this workspace tracks ownership for — distinct from an
          application login. Used for owners, deed parties and case parties who may never sign in.
        </p>
        <div className="mb-4">
          <PersonForm />
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Name</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">नाम (Hindi)</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Relationship</th>
                <th className="px-4 py-2 text-left font-medium text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(people ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 text-slate-900">{p.full_name}</td>
                  <td className="px-4 py-2 text-slate-600">{p.name_hi ?? "—"}</td>
                  <td className="px-4 py-2 text-slate-600">{p.relationship_label ?? "—"}</td>
                  <td className="px-4 py-2">
                    <StatusBadge status={p.active_status ? "active" : "unknown"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
