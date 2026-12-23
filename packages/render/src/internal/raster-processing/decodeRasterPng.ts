import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IPngTexels } from "./IPngTexels";
import { decodePng } from "./decodePng";

/**
 * Decode a PNG file into the picture record the sheet, the comparison and the
 * content hash take: 8-bit RGBA rows from the top.
 *
 * It reads every PNG {@link decodePng} reads, so a still this package encoded
 * and a still FFmpeg wrote read alike, and refuses a chunk whose CRC
 * disagrees. A sample of 16 bits keeps its high byte. Alpha comes from an alpha
 * channel when the file has one and is 255 otherwise; transparency chunks are
 * ignored, because the picture record is opaque and no consumer reads alpha.
 */
export async function decodeRasterPng(
  bytes: Uint8Array,
): Promise<IAutoMovieRasterImage> {
  const { width, height, data }: IPngTexels = await decodePng(bytes, {
    checksums: true,
    transparency: false,
  });
  return {
    width,
    height,
    pixels:
      data instanceof Uint16Array
        ? Uint8ClampedArray.from(data, (sample: number): number => sample >> 8)
        : new Uint8ClampedArray(data.buffer, data.byteOffset, data.length),
  };
}
