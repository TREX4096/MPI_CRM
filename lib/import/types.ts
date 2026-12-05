export type ImportRowError = { row: number; messages: string[] };

export type ImportResult =
  | { status: "idle" }
  | { status: "success"; created: number }
  | { status: "error"; rowErrors: ImportRowError[]; formError?: string };
