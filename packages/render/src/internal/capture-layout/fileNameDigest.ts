import { readSha256Hex } from "../delivery-verification/readSha256Hex";
import { digestRasterBytes } from "../raster-processing/digestRasterBytes";

/** The short digest that keeps two texts apart when their file names meet. */
export function fileNameDigest(text: string): string {
  return readSha256Hex(
    digestRasterBytes(new TextEncoder().encode(text)),
  ).slice(0, 8);
}
