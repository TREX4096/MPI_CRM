"use client";

import { changeRoleAction, reactivateMemberAction, revokeMemberAction } from "./actions";
import type { FamilyRole } from "@/lib/supabase/database.types";

const ROLES: FamilyRole[] = ["super_admin", "family_admin", "family_editor", "family_viewer"];

export function MemberRowActions({
  membershipId,
  role,
  status,
  isSelf,
}: {
  membershipId: string;
  role: FamilyRole;
  status: string;
  isSelf: boolean;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <form action={changeRoleAction}>
        <input type="hidden" name="membershipId" value={membershipId} />
        <select
          name="role"
          defaultValue={role}
          disabled={isSelf}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
          className="rounded-md border border-slate-300 px-2 py-1 text-xs disabled:opacity-50"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </form>
      {status !== "revoked" ? (
        <form action={revokeMemberAction}>
          <input type="hidden" name="membershipId" value={membershipId} />
          <button type="submit" disabled={isSelf} className="text-xs text-red-600 hover:underline disabled:opacity-50">
            Revoke
          </button>
        </form>
      ) : (
        <form action={reactivateMemberAction}>
          <input type="hidden" name="membershipId" value={membershipId} />
          <button type="submit" className="text-xs text-slate-600 hover:underline">
            Reactivate
          </button>
        </form>
      )}
    </div>
  );
}
