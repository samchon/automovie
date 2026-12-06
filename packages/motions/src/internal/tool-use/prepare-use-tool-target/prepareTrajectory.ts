import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IHumanMinimumJerkSplineDerivatives,
} from "../../posture-curves/IHumanMinimumJerkSplineDerivatives";
import {
  prepareHumanMinimumJerkSplineQuintic,
} from "../../posture-curves/prepareHumanMinimumJerkSplineQuintic";

/** Read the minimum-jerk elbow spline between prepared knots. */
export function prepareTrajectory(
  x: readonly (readonly number[])[],
  path: readonly IHumanMinimumJerkSplineDerivatives[],
  h: number,
): (ratio: number) => IAutoMovieVector3 {
  const segments: readonly ((u: number) => number[])[] = x.map(
    (place: readonly number[], k: number): ((u: number) => number[]) => {
      const next: number = (k + 1) % x.length;
      return prepareHumanMinimumJerkSplineQuintic(
        place,
        x[next]!,
        path[k]!.velocity,
        path[next]!.velocity,
        path[k]!.acceleration,
        path[next]!.acceleration,
        h,
      );
    },
  );
  return (ratio: number): IAutoMovieVector3 => {
    const k: number = Math.min(segments.length - 1, Math.floor(ratio / h));
    const p: number[] = segments[k]!((ratio - k * h) / h);
    return { x: p[0]!, y: p[1]!, z: p[2]! };
  };
}
