import type { IAutoMovieVector3 } from "@automovie/interface";

/** Exact binary64 value of `32 * 2^-23` (`2^-18`). */
const TOLERANCE_SCALE: number = 32 / 8_388_608;

/**
 * Pose error plus the single-precision allowance at these coordinates.
 *
 * The allowance is a share of the coordinates alone, so a scene and the same
 * scene at another size are judged alike. The surfaces' own size is in `error`.
 */
export function tolerance(
  error: number,
  first: IAutoMovieVector3,
  second: IAutoMovieVector3 = first,
): number {
  return (
    error +
    TOLERANCE_SCALE *
      Math.max(
        Math.abs(first.x),
        Math.abs(first.y),
        Math.abs(first.z),
        Math.abs(second.x),
        Math.abs(second.y),
        Math.abs(second.z),
      )
  );
}
