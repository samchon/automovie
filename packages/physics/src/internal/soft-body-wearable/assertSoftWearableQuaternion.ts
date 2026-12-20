import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Refuse a squared unit-length error above 1e-6 before
 * rotating a moving anchor offset.
 */
export function assertSoftWearableQuaternion(
  value: IAutoMovieQuaternion,
  label: string,
): void {
  const squaredLength: number =
    value.x * value.x +
    value.y * value.y +
    value.z * value.z +
    value.w * value.w;
  if (Math.abs(squaredLength - 1) > 1e-6)
    throw new Error(`${label} must be unit length`);
}
