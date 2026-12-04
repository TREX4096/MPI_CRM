"use client";

import { useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function RunActionButton({
  label,
  pendingLabel,
  icon,
  variant = "default",
  size = "sm",
  successMessage,
  onRun,
}: {
  label: string;
  pendingLabel?: string;
  icon?: ReactNode;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "sm" | "default";
  successMessage: string;
  onRun: () => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size={size}
      variant={variant}
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          try {
            await onRun();
            toast.success(successMessage);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Something went wrong.");
          }
        });
      }}
    >
      {icon}
      {pending ? (pendingLabel ?? "Working...") : label}
    </Button>
  );
}
