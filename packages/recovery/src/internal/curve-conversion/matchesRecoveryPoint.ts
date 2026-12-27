import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import { metresOfRecoveryPoint } from "./metresOfRecoveryPoint";

/**
 * Whether a control in metres is an observed point in millimetres.
 *
 * Dividing by a thousand and multiplying by a thousandth round apart, so each
 * coordinate may differ by the rounding of both.
 */
export function matchesRecoveryPoint(
  pointMm: Readonly<AutoMovieVector3Tuple>,
  control: Readonly<IAutoMovieVector3>,
): boolean {
  const own: IAutoMovieVector3 = metresOfRecoveryPoint(pointMm);
  return (["x", "y", "z"] as const).every(
    (axis: "x" | "y" | "z"): boolean =>
      Math.abs(own[axis] - control[axis]) <=
        2 * Number.EPSILON * Math.abs(own[axis]),
  );
}
