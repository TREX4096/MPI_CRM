"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function RespondQueryForm({ onRespond }: { onRespond: (formData: FormData) => Promise<void> }) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="flex items-center gap-2"
      action={(formData) => {
        startTransition(async () => {
          try {
            await onRespond(formData);
            toast.success("Response sent.");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not respond.");
          }
        });
      }}
    >
      <Input name="response" placeholder="Type a response..." className="w-64" required />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Sending..." : "Reply"}
      </Button>
    </form>
  );
}
