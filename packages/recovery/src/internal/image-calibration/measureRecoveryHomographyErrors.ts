import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type { IAutoMovieRecoveryHomographyErrorsMeasurement } from "@automovie/interface";

import {
  isRecoveryCameraNumericalRefusal,
} from "../camera-constraints/isRecoveryCameraNumericalRefusal";

/**
 * Measure the RMS of forward and backward pixel transfer distances for
 * corresponding observations.
 */
export function measureRecoveryHomographyErrors(
  model: IAutoMovieRecoveryHomographyErrorsMeasurement.IModel,
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
): (number | null)[] {
  if (first.length !== second.length)
    throw new Error("camera-homography: paired transfer points required");
  return first.map(
    (point: readonly [number, number], at: number): number | null => {
      const other: readonly [number, number] = second[at]!;
      let forward: [number, number, number];
      let backward: [number, number, number];
      // Finite coordinates can overflow the matrix action.
      try {
        forward = AutoMovieGeometryMatrix3.apply(model.matrix, [...point, 1]);
        backward = AutoMovieGeometryMatrix3.apply(model.inverse, [...other, 1]);
      } catch (error: unknown) {
        if (!isRecoveryCameraNumericalRefusal(error)) throw error;
        return null;
      }
      if (forward[2] === 0 || backward[2] === 0) return null;
      const distance: number =
        Math.hypot(
          forward[0] / forward[2] - other[0],
          forward[1] / forward[2] - other[1],
          backward[0] / backward[2] - point[0],
          backward[1] / backward[2] - point[1],
        ) / Math.SQRT2;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      return distance !== Infinity ? distance : null;
    },
  );
}
