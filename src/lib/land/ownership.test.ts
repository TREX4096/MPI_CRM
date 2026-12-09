import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertClose } from "@/test/assert-helpers";
import { addFractions, fractionToDecimal, reduceFraction, summarizeOwnershipShares } from "./ownership";

describe("fraction arithmetic", () => {
  it("reduces fractions to lowest terms", () => {
    assert.deepEqual(reduceFraction({ numerator: 4n, denominator: 8n }), { numerator: 1n, denominator: 2n });
  });

  it("adds fractions exactly, without floating point drift", () => {
    let total = { numerator: 0n, denominator: 1n };
    for (let i = 0; i < 3; i++) {
      total = addFractions(total, { numerator: 1n, denominator: 3n });
    }
    assert.deepEqual(total, { numerator: 1n, denominator: 1n });
  });

  it("converts to decimal only for display", () => {
    assert.equal(fractionToDecimal({ numerator: 1n, denominator: 4n }), 0.25);
  });
});

describe("summarizeOwnershipShares", () => {
  it("reports complete when shares sum to exactly one", () => {
    const summary = summarizeOwnershipShares([
      { shareNumerator: 1, shareDenominator: 2 },
      { shareNumerator: 1, shareDenominator: 2 },
    ]);
    assert.equal(summary.status, "complete");
    assert.equal(summary.totalAsDecimal, 1);
  });

  it("reports incomplete without blocking — never treats a missing share as zero", () => {
    const summary = summarizeOwnershipShares([{ shareNumerator: 1, shareDenominator: 3 }]);
    assert.equal(summary.status, "incomplete");
    assertClose(summary.totalAsDecimal!, 1 / 3);
  });

  it("reports over_allocated when shares exceed one", () => {
    const summary = summarizeOwnershipShares([
      { shareNumerator: 2, shareDenominator: 3 },
      { shareNumerator: 2, shareDenominator: 3 },
    ]);
    assert.equal(summary.status, "over_allocated");
  });

  it("reports unknown when any share is missing, and still allows entry", () => {
    const summary = summarizeOwnershipShares([
      { shareNumerator: 1, shareDenominator: 2 },
      { shareNumerator: null, shareDenominator: null },
    ]);
    assert.equal(summary.status, "unknown");
    assert.equal(summary.hasUnknownShares, true);
  });

  it("reports unknown (not an error) for an empty list", () => {
    assert.equal(summarizeOwnershipShares([]).status, "unknown");
  });
});
