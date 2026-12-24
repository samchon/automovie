/**
 * Whole pixels one colour sample of a pixel format covers across and down: 2 by
 * 2 for 4:2:0, 2 by 1 for 4:2:2 and one pixel for every other format. The
 * raster has to be a multiple of both.
 */
export function chromaStep(pixelFormat: string): readonly [number, number] {
  return pixelFormat.includes("420")
    ? [2, 2]
    : pixelFormat.includes("422")
      ? [2, 1]
      : [1, 1];
}
