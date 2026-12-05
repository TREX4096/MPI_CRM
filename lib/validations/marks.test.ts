import { describe, it, expect } from "vitest";
import { validateMarksObtained } from "./marks";

describe("validateMarksObtained", () => {
  it("accepts marks within range", () => {
    expect(validateMarksObtained("15", 20)).toEqual({ valid: true });
    expect(validateMarksObtained("0", 20)).toEqual({ valid: true });
    expect(validateMarksObtained("20", 20)).toEqual({ valid: true });
  });

  it("rejects marks above the maximum", () => {
    const result = validateMarksObtained("21", 20);
    expect(result.valid).toBe(false);
  });

  it("rejects negative marks", () => {
    const result = validateMarksObtained("-1", 20);
    expect(result.valid).toBe(false);
  });

  it("rejects a non-numeric value", () => {
    const result = validateMarksObtained("abc", 20);
    expect(result.valid).toBe(false);
  });
});
