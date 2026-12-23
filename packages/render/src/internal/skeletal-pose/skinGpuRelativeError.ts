import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";

/**
 * The float32 rounding of the drawn skin relative to the largest coordinate.
 *
 * `SKIN_GPU_RELATIVE_ERROR` counts 64 roundings, which hold for up to eight
 * influences. Each further one adds a product and a sum, two roundings.
 *
 * @param widest The most influences of one vertex.
 */
export function skinGpuRelativeError(widest: number): number {
  return SKIN_GPU_RELATIVE_ERROR * (1 + Math.max(0, widest - 8) / 32);
}
