"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewCoVersionButton({ onCreate }: { onCreate: () => Promise<void> }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          try {
            await onCreate();
            toast.success("New draft version created.");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not create a new version.");
          }
        });
      }}
    >
      <History />
      New version
    </Button>
  );
}
