/**
 * Name the colours that an embedded ICC profile states when they are not those of sRGB,
 * or null.
 *
 * Reads the `profileDescriptionTag` (`desc`) in either ICC v2 (`desc` textDescriptionType)
 * or ICC v4 (`mluc` multiLocalizedUnicodeType). A profile whose description contains `sRGB`
 * returns null; one without a readable description returns a generic label so it is still
 * reported rather than silently treated as sRGB.
 *
 * @reference [ICC.1:2022](https://www.color.org/specification/ICC.1-2022-05.pdf): sections
 *   7.2, 7.3, 9.2.41 (`desc` tag) and 10.15 (`mluc` type); ICC.1:1998-09 (`textDescriptionType`).
 */
export function nameIccProfile(icc: Uint8Array): string | null {
  if (icc.length === 0) return null;
  const description: string | null = readDescription(icc);
  if (description === null || description.length === 0)
    return "an embedded ICC profile";
  return /srgb/iu.test(description) ? null : `the profile "${description}"`;
}

function readDescription(icc: Uint8Array): string | null {
  if (icc.length < 132) return null;
  const tagCount: number = readU32(icc, 128);
  const limit: number = Math.min(tagCount, Math.floor((icc.length - 132) / 12));
  for (let i: number = 0; i < limit; ++i) {
    const entry: number = 132 + 12 * i;
    if (!hasAscii(icc, entry, "desc")) continue;
    const offset: number = readU32(icc, entry + 4);
    const size: number = readU32(icc, entry + 8);
    if (size < 12 || offset + size > icc.length) return null;
    if (hasAscii(icc, offset, "desc"))
      return readV2Description(icc, offset, size);
    if (hasAscii(icc, offset, "mluc"))
      return readV4Description(icc, offset, size);
    return null;
  }
  return null;
}

function readV2Description(
  icc: Uint8Array,
  offset: number,
  size: number,
): string | null {
  const count: number = readU32(icc, offset + 8);
  const end: number = Math.min(offset + 12 + count, offset + size);
  let text: string = "";
  for (let at: number = offset + 12; at < end; ++at) {
    const code: number = icc[at]!;
    if (code === 0) break;
    text += String.fromCharCode(code);
  }
  const trimmed: string = text.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readV4Description(
  icc: Uint8Array,
  offset: number,
  size: number,
): string | null {
  if (size < 16) return null;
  const recordCount: number = readU32(icc, offset + 8);
  const recordSize: number = readU32(icc, offset + 12);
  if (recordCount === 0 || recordSize < 12) return null;
  const limit: number = Math.min(
    recordCount,
    Math.floor((size - 16) / recordSize),
  );
  if (limit === 0) return null;
  let chosen: number = offset + 16;
  for (let i: number = 0; i < limit; ++i) {
    const at: number = offset + 16 + i * recordSize;
    if (icc[at] === 0x65 && icc[at + 1] === 0x6e) {
      chosen = at;
      break;
    }
  }
  const strLength: number = readU32(icc, chosen + 4);
  const strOffset: number = readU32(icc, chosen + 8);
  if (strOffset + strLength > size) return null;
  const start: number = offset + strOffset;
  const end: number = start + strLength;
  let text: string = "";
  for (let at: number = start; at + 1 < end; at += 2) {
    const code: number = (icc[at]! << 8) | icc[at + 1]!;
    if (code === 0) break;
    text += String.fromCharCode(code);
  }
  const trimmed: string = text.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset]! << 24) |
      (bytes[offset + 1]! << 16) |
      (bytes[offset + 2]! << 8) |
      bytes[offset + 3]!) >>>
    0
  );
}

function hasAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (offset + text.length > bytes.length) return false;
  for (let i: number = 0; i < text.length; ++i)
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  return true;
}
