import type { ReactNode } from "react";
import { requireFamilyContext } from "@/lib/family/context";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { current, activeMemberships } = await requireFamilyContext();

  return (
    <AppShell
      familyName={current.familyName}
      role={current.role}
      families={activeMemberships.map((m) => ({ familyId: m.familyId, familyName: m.familyName }))}
    >
      {children}
    </AppShell>
  );
}
