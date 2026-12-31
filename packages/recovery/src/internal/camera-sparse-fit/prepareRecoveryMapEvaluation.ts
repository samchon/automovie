import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";
import type { IAutoMovieRecoveryMapState } from "../contracts";

import { projectRecoveryMapPixel } from "../camera-calibration/projectRecoveryMapPixel";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import type { IRecoveryMapEvaluation } from "./IRecoveryMapEvaluation";

/** Measure trial pixels without constructing a Jacobian for rejected steps. */
export function prepareRecoveryMapEvaluation(
  intrinsics: readonly (readonly number[])[],
  lossScalePx: number,
): (
  state: IAutoMovieRecoveryMapState,
  limitPx: number,
  weight: number,
  bend: number,
  holds?: (state: IAutoMovieRecoveryMapState) => boolean,
) => IRecoveryMapEvaluation | null {
  const pixelScratch: AutoMovieVector2Tuple = [0, 0];

  return function evaluate(
    state: IAutoMovieRecoveryMapState,
    limitPx: number,
    weight: number,
    bend: number,
    holds?: (state: IAutoMovieRecoveryMapState) => boolean,
  ): IRecoveryMapEvaluation | null {
    let cost: number = 0;
    let objective: number = 0;
    let squared: number = 0;
    let worst: number = 0;
    for (const landmark of state.landmarks) {
      for (const observation of landmark.observations) {
        const view: number = observation.viewIndex;
        if (
          !projectRecoveryMapPixel(
            state.poses[view]!,
            landmark.point,
            intrinsics[view]!,
            pixelScratch,
          )
        )
          return null;
        const rx: number = pixelScratch[0] - observation.pixel[0];
        const ry: number = pixelScratch[1] - observation.pixel[1];
        const norm: number = AutoMovieGeometryMath.hypot(rx, ry);
        if (norm >= limitPx) return null;
        const soft = measureRecoverySoftLoss(norm, lossScalePx);
        const ratio: number = norm / limitPx;
        cost += soft.cost - weight * AutoMovieGeometryMath.log1p(-ratio * ratio);
        objective += soft.cost;
        squared += norm * norm;
        if (norm > worst) worst = norm;
      }
    }
    if (holds?.(state) === false) return null;
    return { cost, objective, squared, worst, limitPx, weight, bend };
  };
}
