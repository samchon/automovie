import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ISign } from "./ISign";

/**
 * The sign of a determinant when it exceeds its rounding-error bound, otherwise
 * zero.
 */
export function certifiedSign(determinant: number, magnitude: number): ISign {
  // Keep the error-bound multiplication normal and leave ample headroom above
  // the orientation filters' 3u and 7u leading terms (u = EPSILON / 2).
  return magnitude >= MINIMUM_MAGNITUDE &&
    Math.abs(determinant) > 16 * Number.EPSILON * magnitude
    ? determinant < 0
      ? -1
      : 1
    : 0;
}

/** Two to the power -970. */
const MINIMUM_MAGNITUDE: number = AutoMovieGeometryMath.pow(2, -970);
