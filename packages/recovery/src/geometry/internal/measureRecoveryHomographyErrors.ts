import { AutoMovieEngineMatrix3 } from "@automovie/engine";
import type { IAutoMovieRecoveryHomographyErrorsMeasurement } from "@automovie/interface";

import { isRecoveryCameraNumericalRefusal } from "../../observation/internal/isRecoveryCameraNumericalRefusal";

/*
 * Measure the root-mean-square forward/backward homography transfer in pixels.
 * A mapped point on the projective horizon or an unrepresentable transfer is
 * null, which never counts as finite support for the planar competitor.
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
        forward = AutoMovieEngineMatrix3.apply(model.matrix, [...point, 1]);
        backward = AutoMovieEngineMatrix3.apply(model.inverse, [...other, 1]);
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
