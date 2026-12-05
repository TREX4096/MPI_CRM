import { describe, it, expect } from "vitest";
import { parseCsv, parseCsvRecords } from "./csv-parse";

describe("parseCsv", () => {
  it("parses plain comma-separated rows", () => {
    expect(parseCsv("a,b,c\n1,2,3")).toEqual([
      ["a", "b", "c"],
      ["1", "2", "3"],
    ]);
  });

  it("handles quoted fields with embedded commas, newlines and escaped quotes", () => {
    const input = 'Name,Notes\n"O\'Brien, John","Line1\nLine2 ""quoted"""';
    expect(parseCsv(input)).toEqual([
      ["Name", "Notes"],
      ["O'Brien, John", 'Line1\nLine2 "quoted"'],
    ]);
  });

  it("strips a leading BOM and normalizes CRLF line endings", () => {
    expect(parseCsv("﻿a,b\r\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("parseCsvRecords", () => {
  it("keys each row by its header, trimming cells", () => {
    const records = parseCsvRecords("Full Name, Admission Number \nAsha, MPI001 \n");
    expect(records).toEqual([{ "Full Name": "Asha", "Admission Number": "MPI001" }]);
  });

  it("returns an empty array for a header-only file", () => {
    expect(parseCsvRecords("a,b\n")).toEqual([]);
  });
});
