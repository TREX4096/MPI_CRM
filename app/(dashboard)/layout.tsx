import { requireUser, getPermissionCodes, getRoleCodes } from "@/lib/auth/dal";
import { NAV_GROUPS, filterNavGroups, flattenNavGroups } from "@/lib/permissions/nav";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";

function roleLabel(code: string) {
  return code
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const permissionCodes = getPermissionCodes(user);
  const roleLabels = [...getRoleCodes(user)].map(roleLabel);
  const navGroups = filterNavGroups(NAV_GROUPS, permissionCodes);

  return (
    <SidebarProvider>
      <AppSidebar navGroups={navGroups} roleLabels={roleLabels} />
      <SidebarInset>
        <AppTopbar
          navItems={flattenNavGroups(navGroups)}
          user={{ fullName: user.fullName, email: user.email }}
          roleLabels={roleLabels}
        />
        <main className="flex flex-1 flex-col gap-4 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
