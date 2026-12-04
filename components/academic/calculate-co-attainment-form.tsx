"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function CalculateCoAttainmentForm({
  sessions,
  onCalculate,
}: {
  sessions: { id: string; label: string }[];
  onCalculate: (sessionId: string) => Promise<void>;
}) {
  const [sessionId, setSessionId] = useState<string | undefined>(sessions[0]?.id);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <Select value={sessionId} onValueChange={(value) => setSessionId(value ?? undefined)}>
        <SelectTrigger size="sm" className="w-48">
          <SelectValue placeholder="Choose a session" />
        </SelectTrigger>
        <SelectContent>
          {sessions.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        size="sm"
        disabled={pending || !sessionId}
        onClick={() => {
          if (!sessionId) return;
          startTransition(async () => {
            try {
              await onCalculate(sessionId);
              toast.success("CO attainment calculated.");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not calculate.");
            }
          });
        }}
      >
        <Calculator />
        {pending ? "Calculating..." : "Calculate CO Attainment"}
      </Button>
    </div>
  );
}
