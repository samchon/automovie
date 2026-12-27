import type { IAutoMovieRasterImage } from "@automovie/interface";

import type { IAutoMovieRenderRasterHost } from "../../picture/IAutoMovieRenderRasterHost";
import { decodePng } from "./decodePng";
import { narrowPngTexels } from "./narrowPngTexels";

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
  host?: Pick<IAutoMovieRenderRasterHost, "inflate" | "crc32">,
): Promise<IAutoMovieRasterImage> {
  return narrowPngTexels(
    await decodePng(bytes, {
      checksums: true,
      transparency: false,
      ...(host === undefined ? {} : { host }),
    }),
  );
}
