import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertClose } from "@/test/assert-helpers";
import { convertAreaToSqm } from "./area";

describe("convertAreaToSqm", () => {
  it("converts acres to square metres", () => {
    const result = convertAreaToSqm(1, "acre");
    assert.equal(result.convertible, true);
    assertClose(result.areaSqm!, 4046.8564224, 4);
  });

  it("converts decimal (1/100 acre, Bihar standard) to square metres", () => {
    const result = convertAreaToSqm(100, "decimal");
    assert.equal(result.convertible, true);
    assertClose(result.areaSqm!, 4046.8564224, 3);
  });

  it("converts hectares to square metres", () => {
    const result = convertAreaToSqm(2, "hectare");
    assert.equal(result.areaSqm, 20000);
  });

  it("is case/space insensitive on the unit", () => {
    const result = convertAreaToSqm(1, "Square Feet");
    assert.equal(result.convertible, true);
    assertClose(result.areaSqm!, 0.09290304, 6);
  });

  it("never guesses a conversion for a regionally ambiguous unit like Bigha", () => {
    const result = convertAreaToSqm(5, "bigha");
    assert.equal(result.convertible, false);
    assert.equal(result.areaSqm, null);
  });

  it("returns null when the value or unit is missing", () => {
    assert.equal(convertAreaToSqm(null, "acre").areaSqm, null);
    assert.equal(convertAreaToSqm(5, null).areaSqm, null);
  });

  it("rejects negative or non-finite values rather than converting them", () => {
    assert.equal(convertAreaToSqm(-5, "acre").convertible, false);
    assert.equal(convertAreaToSqm(Number.NaN, "acre").convertible, false);
  });
});
