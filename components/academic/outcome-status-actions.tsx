"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "outline",
  SUBMITTED: "secondary",
  UNDER_REVIEW: "secondary",
  APPROVED: "default",
  REJECTED: "destructive",
  ARCHIVED: "outline",
};

/**
 * Submit/Approve/Reject controls for any OutcomeStatus-bearing record
 * (CO, PO, PSO). The caller binds the id into each server action before
 * passing it in -- see PLAN.md section 9.3's Draft -> Submitted ->
 * Under Review -> Approved/Rejected workflow.
 */
export function OutcomeStatusActions({
  status,
  canSubmit,
  canApprove,
  onSubmit,
  onApprove,
  onReject,
}: {
  status: string;
  canSubmit: boolean;
  canApprove: boolean;
  onSubmit: () => Promise<void>;
  onApprove: () => Promise<void>;
  onReject: () => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<void>, label: string) {
    startTransition(async () => {
      try {
        await action();
        toast.success(label);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update status.");
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant={STATUS_VARIANT[status] ?? "outline"}>{status}</Badge>
      {canSubmit && status === "DRAFT" ? (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run(onSubmit, "Submitted for review.")}
        >
          Submit
        </Button>
      ) : null}
      {canApprove && (status === "SUBMITTED" || status === "UNDER_REVIEW") ? (
        <>
          <Button size="sm" disabled={pending} onClick={() => run(onApprove, "Approved.")}>
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => run(onReject, "Rejected.")}
          >
            Reject
          </Button>
        </>
      ) : null}
    </div>
  );
}
