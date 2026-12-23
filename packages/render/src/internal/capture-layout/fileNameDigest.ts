import { digestRasterBytes } from "../raster-processing/digestRasterBytes";

/** The short digest that keeps two texts apart when their file names meet. */
export function fileNameDigest(text: string): string {
  const prefix: string = "sha256:";
  return digestRasterBytes(new TextEncoder().encode(text)).slice(
    prefix.length,
    prefix.length + 8,
  );
}
