/**
 * Minimal magic-byte sniffing so an upload is validated by its actual bytes,
 * not just the filename extension or the browser-supplied MIME type (plan.md
 * section 5 rule 10). Covers the formats this app accepts; anything else is
 * rejected rather than guessed at.
 */
export function sniffMimeType(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;

  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return "application/pdf"; // %PDF
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png"; // \x89PNG
  }
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp"; // RIFF....WEBP
  }
  if ((bytes[0] === 0x49 && bytes[1] === 0x49) || (bytes[0] === 0x4d && bytes[1] === 0x4d)) {
    return "image/tiff";
  }

  return null;
}
