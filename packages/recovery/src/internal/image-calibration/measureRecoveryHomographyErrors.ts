import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
} from "@automovie/geometry";
import type { IAutoMovieRecoveryHomographyErrorsMeasurement } from "@automovie/interface";

import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";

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
        if (readRecoverySolverRefusal(error) === null) throw error;
        return null;
      }
      if (
        forward[2] !== 0 &&
        backward[2] !== 0 &&
        forward[0] > -Infinity && forward[0] < Infinity &&
        forward[1] > -Infinity && forward[1] < Infinity &&
        forward[2] > -Infinity && forward[2] < Infinity &&
        backward[0] > -Infinity && backward[0] < Infinity &&
        backward[1] > -Infinity && backward[1] < Infinity &&
        backward[2] > -Infinity && backward[2] < Infinity
      ) {
        const dx1: number = forward[0] / forward[2] - other[0];
        const dy1: number = forward[1] / forward[2] - other[1];
        const dx2: number = backward[0] / backward[2] - point[0];
        const dy2: number = backward[1] / backward[2] - point[1];
        const distance: number =
          AutoMovieGeometryMath.hypot(
            AutoMovieGeometryMath.hypot(dx1, dy1),
            AutoMovieGeometryMath.hypot(dx2, dy2),
          ) / Math.SQRT2;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        return distance >= 0 && distance < Infinity ? distance : null;
      }
      return null;
    },
  );
}
