import Link from "next/link";
import { cn } from "@/lib/utils";

export function Tabs({
  basePath,
  active,
  tabs,
}: {
  basePath: string;
  active: string;
  tabs: { key: string; label: string }[];
}) {
  return (
    <div className="mb-6 flex flex-wrap gap-1 border-b border-slate-200">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={`${basePath}?tab=${tab.key}`}
          className={cn(
            "rounded-t-md px-3 py-2 text-sm font-medium",
            active === tab.key ? "border-b-2 border-slate-900 text-slate-900" : "text-slate-500 hover:text-slate-800",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
