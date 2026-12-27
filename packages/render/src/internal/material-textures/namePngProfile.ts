import type { IPngChunk } from "../raster-processing/IPngChunk";
import { walkPngChunks } from "../raster-processing/walkPngChunks";

/**
 * Name the colours that a PNG file states when they are not those of sRGB, or null.
 *
 * `cICP` ranks before `iCCP`. A profile is known by the name that its chunk begins
 * with, which has the letters `sRGB` in the usual ones of that space.
 *
 * @reference W3C PNG specification, third edition, sections 4.3, 11.3.2.3 and
 *   11.3.2.6; the numbers of sRGB in ITU-T H.273, tables 2 and 3.
 */
export function namePngProfile(bytes: Uint8Array): string | null {
  const chunks: readonly IPngChunk[] = walkPngChunks(bytes).chunks;
  function find(type: string): Uint8Array | undefined {
    return chunks.find(
      (chunk: IPngChunk): boolean => chunk.type === type,
    )?.data;
  }
  const code: Uint8Array | undefined = find("cICP");
  if (code !== undefined)
    return code[0] === 1 && code[1] === 13
      ? null
      : `the code points ${Array.from(code).join(", ")}`;
  const profile: Uint8Array | undefined = find("iCCP");
  if (profile === undefined) return null;
  const end: number = profile.indexOf(0);
  const name: string = String.fromCharCode(
    ...profile.subarray(0, end < 0 ? 0 : end),
  );
  return /srgb/iu.test(name) ? null : `the profile "${name}"`;
}
