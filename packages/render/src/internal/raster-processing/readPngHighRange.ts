import type { IPngHighRange } from "./IPngHighRange";
import { walkPngChunks } from "./walkPngChunks";

/** The names of the code points a high dynamic range picture is made in. */
const PRIMARIES: Readonly<Record<number, IPngHighRange["primaries"]>> = {
  1: "bt709",
  9: "bt2020",
  12: "p3-d65",
};

/**
 * Read from the `cICP` chunk of a PNG file whether its samples are of high
 * dynamic range, and return null for a file of any other kind or without the
 * chunk. It refuses a high dynamic range file of primaries this package cannot
 * show.
 *
 * @reference W3C PNG specification, third edition, section 11.3.2.6; Rec.
 *   ITU-T H.273, tables 2 and 3.
 */
export function readPngHighRange(bytes: Uint8Array): IPngHighRange | null {
  const data: Uint8Array | undefined = walkPngChunks(bytes).chunks.find(
    ({ type }): boolean => type === "cICP",
  )?.data;
  const transfer: IPngHighRange["transfer"] | null =
    data?.[1] === 16 ? "pq" : data?.[1] === 18 ? "hlg" : null;
  if (data === undefined || transfer === null) return null;
  const primaries: IPngHighRange["primaries"] | undefined = PRIMARIES[data[0]!];
  if (primaries === undefined)
    throw new Error(
      `A high dynamic range picture of the colour primaries ${data[0]} cannot be shown`,
    );
  return { transfer, primaries };
}
