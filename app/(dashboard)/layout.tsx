import { requireUser, getPermissionCodes, getRoleCodes } from "@/lib/auth/dal";
import { NAV_GROUPS, filterNavGroups, flattenNavGroups, type NavGroup } from "@/lib/permissions/nav";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";
import { prisma } from "@/lib/prisma/client";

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

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  // "My Teaching" / "My Academics" aren't gated by a permission code --
  // a Student holds none at all (lib/permissions/constants.ts) -- they
  // depend on whether this account is actually linked to a Faculty/Student
  // record, so they're built here rather than in the static NAV_GROUPS.
  const portalGroup: NavGroup = {
    title: "My Portal",
    items: [
      ...(user.facultyProfile
        ? [{ title: "My Teaching", href: "/teacher", icon: "teaching" as const }]
        : []),
      ...(user.studentProfile
        ? [
            { title: "My Academics", href: "/student", icon: "myAcademics" as const },
            { title: "Feedback", href: "/student/feedback", icon: "feedback" as const },
          ]
        : []),
    ],
  };

  // NAV_GROUPS[0] is the ungrouped Dashboard entry (no permission
  // requirement, so filtering never drops it) -- slice it off to insert
  // My Portal right after it.
  const filteredGroups = filterNavGroups(NAV_GROUPS, permissionCodes);
  const navGroups = [
    ...filteredGroups.slice(0, 1),
    ...(portalGroup.items.length > 0 ? [portalGroup] : []),
    ...filteredGroups.slice(1),
  ];

  return (
    <SidebarProvider>
      <AppSidebar navGroups={navGroups} roleLabels={roleLabels} />
      <SidebarInset>
        <AppTopbar
          navItems={flattenNavGroups(navGroups)}
          user={{ fullName: user.fullName, email: user.email }}
          roleLabels={roleLabels}
          notifications={notifications.map((n) => ({
            id: n.id,
            type: n.type,
            title: n.title,
            body: n.body,
            linkPath: n.linkPath,
            isRead: n.isRead,
            createdAt: n.createdAt.toISOString(),
          }))}
        />
        <main className="flex flex-1 flex-col gap-4 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
