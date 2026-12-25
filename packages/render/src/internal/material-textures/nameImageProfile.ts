import { SIGNATURE } from "../raster-processing/SIGNATURE";
import { nameIccProfile } from "./nameIccProfile";
import { namePngProfile } from "./namePngProfile";

/**
 * Name the colours that a PNG, JPEG or WebP file states when they are not those of sRGB,
 * or null.
 *
 * PNG reads `cICP` and `iCCP`, JPEG reassembles `APP2` (`ICC_PROFILE\0`) segments before
 * the scan start, and WebP reads the RIFF `ICCP` chunk.
 *
 * @reference [ICC.1:2022](https://www.color.org/specification/ICC.1-2022-05.pdf): Annex B.4
 *   (embedding ICC profiles in JPEG APP2 markers).
 * @reference [RFC 9649](https://www.rfc-editor.org/rfc/rfc9649): WebP container RIFF chunk
 *   layout and `ICCP` chunk.
 */
export function nameImageProfile(bytes: Uint8Array): string | null {
  if (
    bytes.length >= SIGNATURE.length &&
    SIGNATURE.every((value: number, i: number): boolean => bytes[i] === value)
  )
    return namePngProfile(bytes);
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8)
    return readJpegProfile(bytes);
  if (
    bytes.length >= 12 &&
    hasAscii(bytes, 0, "RIFF") &&
    hasAscii(bytes, 8, "WEBP")
  )
    return readWebpProfile(bytes);
  return null;
}

function readJpegProfile(bytes: Uint8Array): string | null {
  let at: number = 2;
  let total: number = 0;
  const chunks: Map<number, Uint8Array> = new Map();
  while (at + 1 < bytes.length) {
    if (bytes[at] !== 0xff) break;
    while (at < bytes.length && bytes[at] === 0xff) ++at;
    if (at >= bytes.length) break;
    const marker: number = bytes[at++]!;
    if (marker === 0xd9 || marker === 0xda) break;
    if (
      marker === 0x00 ||
      marker === 0x01 ||
      (marker >= 0xd0 && marker <= 0xd8)
    )
      continue;
    if (at + 2 > bytes.length) break;
    const length: number = (bytes[at]! << 8) | bytes[at + 1]!;
    if (length < 2 || at + length > bytes.length) break;
    const start: number = at + 2;
    const end: number = at + length;
    at = end;
    if (
      marker === 0xe2 &&
      end - start >= 14 &&
      hasAscii(bytes, start, "ICC_PROFILE\0")
    ) {
      const sequence: number = bytes[start + 12]!;
      const count: number = bytes[start + 13]!;
      if (sequence >= 1 && count >= 1 && sequence <= count) {
        if (total === 0) total = count;
        if (count === total && !chunks.has(sequence))
          chunks.set(sequence, bytes.subarray(start + 14, end));
      }
    }
  }
  if (total === 0 || chunks.size === 0) return null;
  let byteLength: number = 0;
  const ordered: Uint8Array[] = [];
  for (let seq: number = 1; seq <= total; ++seq) {
    const part: Uint8Array | undefined = chunks.get(seq);
    if (part === undefined) break;
    ordered.push(part);
    byteLength += part.length;
  }
  if (ordered.length === 0) return "an embedded ICC profile";
  if (ordered.length === 1) return nameIccProfile(ordered[0]!);
  const combined: Uint8Array = new Uint8Array(byteLength);
  let offset: number = 0;
  for (const part of ordered) {
    combined.set(part, offset);
    offset += part.length;
  }
  return nameIccProfile(combined);
}

function readWebpProfile(bytes: Uint8Array): string | null {
  let at: number = 12;
  while (at + 8 <= bytes.length) {
    const size: number =
      (bytes[at + 4]! |
        (bytes[at + 5]! << 8) |
        (bytes[at + 6]! << 16) |
        (bytes[at + 7]! << 24)) >>>
      0;
    const start: number = at + 8;
    const end: number = start + size;
    if (end > bytes.length) break;
    if (hasAscii(bytes, at, "ICCP"))
      return nameIccProfile(bytes.subarray(start, end));
    at = end + (size & 1);
  }
  return null;
}

function hasAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (offset + text.length > bytes.length) return false;
  for (let i: number = 0; i < text.length; ++i)
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  return true;
}
