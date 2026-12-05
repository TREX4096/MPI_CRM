"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Building2,
  Users,
  ScrollText,
  Landmark,
  CalendarRange,
  GraduationCap,
  Layers,
  BookOpen,
  UserCog,
  UsersRound,
  Presentation,
  BookOpenCheck,
  FileChartColumn,
  MessageSquare,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { NavGroup, NavIconName } from "@/lib/permissions/nav";

// Icon components are resolved here, client-side, by name -- NAV_GROUPS is
// built in a Server Component and passing the actual icon function
// references across that boundary isn't allowed (see nav.ts's comment).
const ICONS: Record<NavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  building: Building2,
  users: Users,
  audit: ScrollText,
  department: Landmark,
  calendar: CalendarRange,
  graduation: GraduationCap,
  layers: Layers,
  book: BookOpen,
  userCog: UserCog,
  usersRound: UsersRound,
  teaching: Presentation,
  myAcademics: BookOpenCheck,
  reports: FileChartColumn,
  feedback: MessageSquare,
};

export function AppSidebar({
  navGroups,
  roleLabels,
}: {
  navGroups: NavGroup[];
  roleLabels: string[];
}) {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <Image
            src="/branding/mpi-logo.webp"
            alt="MPI"
            width={28}
            height={28}
            className="shrink-0"
          />
          <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold text-sidebar-foreground">
              MPI ERP
            </span>
            <span className="truncate text-xs text-sidebar-foreground/70">
              {roleLabels.join(" · ") || "No role assigned"}
            </span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group, groupIndex) => (
          <SidebarGroup key={group.title ?? groupIndex}>
            {group.title ? <SidebarGroupLabel>{group.title}</SidebarGroupLabel> : null}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = ICONS[item.icon];
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        render={<Link href={item.href} />}
                        isActive={isActive}
                        tooltip={item.title}
                      >
                        <Icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <p className="px-2 py-1 text-[11px] text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
          Magadh Professional Institute
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
