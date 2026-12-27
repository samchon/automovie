import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieCubicBezierControls3 } from "@automovie/interface";

/**
 * Tell whether two cubics are the same line, and whether they run alike.
 *
 * @param a One cubic.
 * @param b The other.
 * @param rounding The largest distance that rounding alone puts between two
 *   copies of a control point.
 * @returns 1 for the same direction, -1 for the opposite one, 0 for two lines.
 */
export function matchRecoveryCubicSpans(
  a: AutoMovieCubicBezierControls3,
  b: AutoMovieCubicBezierControls3,
  rounding: number,
): 1 | -1 | 0 {
  for (const direction of [1, -1] as const)
    if (
      a.every((p, i: number): boolean => {
        const q: AutoMovieCubicBezierControls3[number] = b[direction > 0 ? i : 3 - i]!;
        return AutoMovieGeometryMath.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) <= rounding;
      })
    )
      return direction;
  return 0;
}
