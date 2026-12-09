import { cn } from "@/lib/utils";

const TONE_CLASSES: Record<string, string> = {
  neutral: "bg-slate-100 text-slate-700",
  info: "bg-blue-100 text-blue-800",
  success: "bg-green-100 text-green-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-800",
};

const STATUS_TONE: Record<string, keyof typeof TONE_CLASSES> = {
  verified: "success",
  approved: "success",
  approved_issued: "success",
  decided: "success",
  active: "success",
  done: "success",
  closed: "neutral",
  pending_review: "warning",
  preparing: "warning",
  submitted: "info",
  under_process: "info",
  objection_or_query: "warning",
  query_raised: "warning",
  discrepancy_found: "danger",
  rejected: "danger",
  withdrawn: "neutral",
  unknown: "neutral",
  invited: "warning",
  revoked: "danger",
  not_applied: "neutral",
};

// Always paired with text, never color alone, per plan.md section 7.
export function StatusBadge({ status }: { status: string }) {
  const tone = STATUS_TONE[status] ?? "neutral";
  const label = status.replaceAll("_", " ");
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize", TONE_CLASSES[tone])}>
      {label}
    </span>
  );
}
