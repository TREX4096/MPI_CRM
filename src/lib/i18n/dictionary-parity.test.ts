import { describe, it } from "node:test";
import assert from "node:assert/strict";
import en from "./dictionaries/en.json";
import hi from "./dictionaries/hi.json";

function keyPaths(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([key, value]) => keyPaths(value, prefix ? `${prefix}.${key}` : key));
}

describe("i18n dictionary parity", () => {
  it("has the exact same key structure in English and Hindi", () => {
    assert.deepEqual(keyPaths(hi).sort(), keyPaths(en).sort());
  });

  it("has no empty translation strings", () => {
    const emptyKeys = keyPaths(hi).filter((path) => {
      const value = path.split(".").reduce<unknown>((acc, key) => (acc as Record<string, unknown>)?.[key], hi);
      return typeof value === "string" && value.trim().length === 0;
    });
    assert.deepEqual(emptyKeys, []);
  });
});
