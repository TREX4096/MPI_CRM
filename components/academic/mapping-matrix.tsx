"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/**
 * CO x PO/PSO mapping grid. Strength is 0 (none) to 3 (high) per PLAN.md
 * 11.1. Selecting 0 deletes the underlying mapping row rather than storing
 * a zero -- see setCoPoMapping/setCoPsoMapping.
 */
export function MappingMatrix({
  rows,
  columns,
  cellValues,
  canEdit,
  onSetCell,
}: {
  rows: { id: string; code: string }[];
  columns: { id: string; code: string }[];
  cellValues: Record<string, number>;
  canEdit: boolean;
  onSetCell: (rowId: string, columnId: string, strength: number) => Promise<void>;
}) {
  const [pending, startTransition] = useTransition();

  if (rows.length === 0 || columns.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Add {rows.length === 0 ? "course outcomes" : "programme outcomes"} first to build this
        mapping matrix.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border bg-muted/50 p-2 text-left font-medium">CO \ Outcome</th>
            {columns.map((col) => (
              <th key={col.id} className="border bg-muted/50 p-2 text-center font-medium">
                {col.code}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th className="border p-2 text-left font-medium">{row.code}</th>
              {columns.map((col) => {
                const key = `${row.id}:${col.id}`;
                const value = cellValues[key] ?? 0;
                return (
                  <td key={col.id} className="border p-1 text-center">
                    {canEdit ? (
                      <Select
                        value={String(value)}
                        disabled={pending}
                        onValueChange={(next) => {
                          startTransition(async () => {
                            try {
                              await onSetCell(row.id, col.id, Number(next));
                            } catch {
                              toast.error("Could not update mapping.");
                            }
                          });
                        }}
                      >
                        <SelectTrigger size="sm" className="mx-auto w-16 justify-center">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">0</SelectItem>
                          <SelectItem value="1">1</SelectItem>
                          <SelectItem value="2">2</SelectItem>
                          <SelectItem value="3">3</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <span>{value || "—"}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
