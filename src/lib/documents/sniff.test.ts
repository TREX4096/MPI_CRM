import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sniffMimeType } from "./sniff";

describe("sniffMimeType", () => {
  it("detects PDF from its magic bytes, not a trusted extension", () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    assert.equal(sniffMimeType(bytes), "application/pdf");
  });

  it("detects JPEG", () => {
    assert.equal(sniffMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  });

  it("detects PNG", () => {
    assert.equal(sniffMimeType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])), "image/png");
  });

  it("returns null for content that does not match any allowed signature", () => {
    const bytes = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
    assert.equal(sniffMimeType(bytes), null);
  });

  it("returns null for a file that is too short to sniff", () => {
    assert.equal(sniffMimeType(new Uint8Array([0x25, 0x50])), null);
  });
});
