"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PublishAssessmentButton({ onPublish }: { onPublish: () => Promise<void> }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          try {
            await onPublish();
            toast.success("Assessment published. Marks changes now require a reason.");
          } catch {
            toast.error("Could not publish.");
          }
        });
      }}
    >
      <CheckCircle2 />
      Publish
    </Button>
  );
}
