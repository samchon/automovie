import type { IAutoMovieDrawDepthResult } from "@automovie/interface";

/**
 * The least and the greatest distance over an RGBA raster whose red holds
 * reciprocal camera-space distance, zero where nothing is drawn.
 */
export function readDepthExtent(
  inverse: Float32Array,
): IAutoMovieDrawDepthResult.IExtent | null {
  let least: number = Infinity;
  let greatest: number = 0;
  for (let at: number = 0; at < inverse.length; at += 4) {
    const value: number = inverse[at]!;
    if (value <= 0) continue;
    if (value < least) least = value;
    if (value > greatest) greatest = value;
  }
  return greatest === 0 ? null : { near: 1 / greatest, far: 1 / least };
}
