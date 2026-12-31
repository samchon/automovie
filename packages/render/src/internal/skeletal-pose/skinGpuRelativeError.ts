import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";

/**
 * The float32 rounding of a skin drawn from baked rows, relative to its absolute products.
 *
 * The shader mixes two neighbouring rows, takes the product of a row and a point, and adds the
 * weighted places. GLSL ES lets each sum and product be off by one step of 2^-23, so four
 * influences take about 12 steps. `SKIN_GPU_RELATIVE_ERROR` allows 32, which also cover eight. Each
 * further influence is given one more.
 *
 * It is no bound for a skin that follows joints, whose matrices round by their distance from
 * the origin and whose rotations can cancel. `boundSkinRounding` counts that one.
 *
 * @param widest The most influences of one vertex.
 */
export function skinGpuRelativeError(widest: number): number {
  return SKIN_GPU_RELATIVE_ERROR * (1 + Math.max(0, widest - 8) / 32);
}
