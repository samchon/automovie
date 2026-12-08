import { digestRasterBytes } from "../raster-processing/digestRasterBytes";

/** Compute the lowercase SHA-256 hex digest of world-root bytes. */
export function worldRootSha256(bytes: Uint8Array): string {
  return digestRasterBytes(bytes).slice("sha256:".length);
}
