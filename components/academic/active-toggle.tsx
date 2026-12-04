"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

export function ActiveToggle({
  isActive,
  onToggle,
}: {
  isActive: boolean;
  onToggle: (next: boolean) => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Switch
      checked={isActive}
      disabled={pending}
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
