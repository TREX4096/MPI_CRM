import assert from "node:assert/strict";

/** Node's assert has no toBeCloseTo equivalent; this fills that gap for the few float comparisons we need. */
export function assertClose(actual: number, expected: number, precisionDigits = 6) {
  const diff = Math.abs(actual - expected);
  const tolerance = 10 ** -precisionDigits;
  assert.ok(diff < tolerance, `expected ${actual} to be close to ${expected} (diff ${diff}, tolerance ${tolerance})`);
}
