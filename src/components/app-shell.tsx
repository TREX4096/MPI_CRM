"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOutAction } from "@/lib/auth/actions";
import { switchFamilyAction } from "@/lib/family/actions";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { LanguageSwitcher } from "@/components/language-switcher";
import { cn } from "@/lib/utils";
import type { FamilyRole } from "@/lib/supabase/database.types";

interface NavItem {
  href: string;
  labelKey: keyof ReturnType<typeof useLanguage>["dict"]["nav"];
}

interface NavGroup {
  titleKey?: keyof ReturnType<typeof useLanguage>["dict"]["nav"];
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  { items: [{ href: "/app", labelKey: "overview" }] },
  {
    titleKey: "landRegistry",
    items: [
      { href: "/app/land/districts", labelKey: "districts" },
      { href: "/app/land/mauzas", labelKey: "mauzas" },
      { href: "/app/land/khatas", labelKey: "khatas" },
      { href: "/app/land/parcels", labelKey: "parcels" },
      { href: "/app/deeds", labelKey: "deeds" },
      { href: "/app/ownership", labelKey: "ownership" },
    ],
  },
  { items: [{ href: "/app/documents", labelKey: "documents" }] },
  { items: [{ href: "/app/maps", labelKey: "maps" }] },
  {
    titleKey: "revenueMutation",
    items: [
      { href: "/app/revenue/jamabandi", labelKey: "jamabandi" },
      { href: "/app/revenue/receipts", labelKey: "landReceipts" },
      { href: "/app/revenue/lpc", labelKey: "lpc" },
      { href: "/app/revenue/mutations", labelKey: "mutations" },
      { href: "/app/revenue/corrections", labelKey: "corrections" },
    ],
  },
  { items: [{ href: "/app/legal/cases", labelKey: "legalMatters" }] },
  { items: [{ href: "/app/tasks", labelKey: "tasks" }] },
  { items: [{ href: "/app/family", labelKey: "family" }] },
  {
    items: [
      { href: "/app/settings", labelKey: "settings" },
      { href: "/app/audit", labelKey: "audit" },
    ],
  },
];

export function AppShell({
  familyName,
  role,
  families,
  children,
}: {
  familyName: string;
  role: FamilyRole;
  families: { familyId: string; familyName: string }[];
  children: React.ReactNode;
}) {
  const { dict } = useLanguage();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (
    <nav className="space-y-6 px-3 py-4 text-sm">
      {NAV_GROUPS.map((group, idx) => (
        <div key={idx}>
          {group.titleKey && (
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
              {dict.nav[group.titleKey]}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href || (item.href !== "/app" && pathname?.startsWith(item.href));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100",
                      active && "bg-slate-900 text-white hover:bg-slate-900",
                    )}
                  >
                    {dict.nav[item.labelKey]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 flex-shrink-0 border-r border-slate-200 bg-white md:block">
        <div className="border-b border-slate-200 px-4 py-4">
          <p className="font-semibold text-slate-900">{dict.app.name}</p>
        </div>
        {nav}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/30 md:hidden" onClick={() => setMobileOpen(false)}>
          <aside className="h-full w-64 bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-slate-200 px-4 py-4">
              <p className="font-semibold text-slate-900">{dict.app.name}</p>
            </div>
            {nav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md border border-slate-300 px-2 py-1 text-sm md:hidden"
              aria-label="Open menu"
            >
              ☰
            </button>
            {families.length > 1 ? (
              <form action={switchFamilyAction}>
                <select
                  name="familyId"
                  defaultValue={families.find((f) => f.familyName === familyName)?.familyId}
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                >
                  {families.map((f) => (
                    <option key={f.familyId} value={f.familyId}>
                      {f.familyName}
                    </option>
                  ))}
                </select>
              </form>
            ) : (
              <p className="text-sm font-medium text-slate-700">{familyName}</p>
            )}
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{role}</span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <form action={signOutAction}>
              <button type="submit" className="text-sm text-slate-600 hover:text-slate-900">
                {dict.common.signOut}
              </button>
            </form>
          </div>
        </header>
        <main className="flex-1 bg-slate-50 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
