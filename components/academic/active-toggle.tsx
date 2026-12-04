"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

export function ActiveToggle({
  isActive,
  onToggle,
  label,
}: {
  isActive: boolean;
  onToggle: (next: boolean) => Promise<void>;
  /** Accessible name, e.g. "Active status for Computer Science" -- a bare switch has no visible text. */
  label: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Switch
      checked={isActive}
      disabled={pending}
      aria-label={label}
      onCheckedChange={(next) => {
        startTransition(async () => {
          try {
            await onToggle(next);
          } catch {
            toast.error("Could not update status.");
          }
        });
      }}
    />
  );
}
