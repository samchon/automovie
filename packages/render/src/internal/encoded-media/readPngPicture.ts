import type {
  AutoMovieProductionPngColor,
  IAutoMovieProductionPngPicture,
} from "@automovie/interface";

import type { IPngChunk } from "../raster-processing/IPngChunk";
import type { IPngHeader } from "../raster-processing/IPngHeader";
import { decodePng } from "../raster-processing/decodePng";
import { readPngHeader } from "../raster-processing/readPngHeader";
import { walkPngChunks } from "../raster-processing/walkPngChunks";

/** The channel layout each PNG colour type stores. */
const COLORS: Readonly<Record<number, AutoMovieProductionPngColor>> = {
  0: "gray",
  2: "rgb",
  3: "palette",
  4: "gray-alpha",
  6: "rgba",
};

/**
 * Read from a PNG file the facts a profile is compared with. The file is
 * decoded first, so one that is cut, damaged or no PNG is refused with the
 * reason and its header alone proves nothing.
 *
 * Of several colour chunks the one the specification ranks highest is named:
 * `cICP`, `iCCP`, `sRGB`, then `gAMA`.
 *
 * @reference W3C PNG specification, third edition, sections 4.3, 11.3.2 and
 *   11.3.4.3.
 */
export async function readPngPicture(
  bytes: Uint8Array,
): Promise<IAutoMovieProductionPngPicture> {
  await decodePng(bytes, { checksums: true, transparency: true });
  const chunks: readonly IPngChunk[] = walkPngChunks(bytes).chunks;
  const find = (type: string): Uint8Array | null =>
    chunks.find((chunk: IPngChunk): boolean => chunk.type === type)?.data ??
    null;
  const header: IPngHeader = readPngHeader(find("IHDR"));
  const gamma: Uint8Array | null = find("gAMA");
  const aspect: Uint8Array | null = find("pHYs");
  const word = (data: Uint8Array, at: number): number =>
    new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(at);
  return {
    width: header.width,
    height: header.height,
    bitDepth: header.depth,
    color: COLORS[header.colour]!,
    alpha:
      header.colour === 4 || header.colour === 6 || find("tRNS") !== null
        ? "straight"
        : "none",
    interlace: header.interlaced ? "adam7" : "none",
    colorSpace:
      find("cICP") !== null
        ? "cicp"
        : find("iCCP") !== null
          ? "icc"
          : find("sRGB") !== null
            ? "srgb"
            : gamma !== null
              ? "gamma"
              : "unidentified",
    ...(gamma !== null ? { gamma: word(gamma, 0) / 100_000 } : {}),
    pixelAspect:
      aspect !== null
        ? {
            kind: "explicit",
            x: word(aspect, 0),
            y: word(aspect, 4),
            unit: aspect[8] === 1 ? 1 : 0,
          }
        : { kind: "square" },
    orientation: find("eXIf") !== null ? "metadata-present" : "upright",
  };
}
