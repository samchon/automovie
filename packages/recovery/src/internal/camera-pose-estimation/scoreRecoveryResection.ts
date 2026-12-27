import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionScore,
} from "../contracts";

import { projectRecoveryMapPixel } from "../camera-calibration/projectRecoveryMapPixel";

/**
 * Keep the observations within the inclusive pixel gate in input order.
 * Each rejected or invisible point pays the same squared cutoff.
 * The caller keeps one projection pair for the entire search.
 */
export function scoreRecoveryResection(
  pose: IAutoMovieRecoveryMapPose,
  points: readonly (readonly [number, number, number])[],
  pixels: readonly (readonly [number, number])[],
  intrinsic: readonly number[],
  limitPx: number,
  projectedPixel: AutoMovieVector2Tuple,
): IAutoMovieRecoveryResectionScore {
  const indices: number[] = [];
  let cost: number = 0;
  const limitSq: number = limitPx * limitPx;
  for (let at: number = 0; at < points.length; at++) {
    if (!projectRecoveryMapPixel(
      pose,
      points[at]!,
      intrinsic,
      projectedPixel,
    )) {
      cost += limitSq;
      continue;
    }
    const target: readonly [number, number] = pixels[at]!;
    const error: number = AutoMovieGeometryMath.hypot(
      projectedPixel[0] - target[0],
      projectedPixel[1] - target[1],
    );
    if (error <= limitPx) indices.push(at);
    const clamped: number = Math.min(error, limitPx);
    cost += clamped * clamped;
  }
  return { indices, cost };
}
