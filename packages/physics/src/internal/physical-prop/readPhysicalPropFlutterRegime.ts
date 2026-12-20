import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion as Quaternion,
} from "@automovie/geometry";
import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import type { AutoMoviePhysicsProp } from "../../physics/dynamics/AutoMoviePhysicsProp";

const FILM_REFINEMENT_ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;

/** Read visible angular runs rather than infer a regime from material alone. */
export function readPhysicalPropFlutterRegime(
  fall: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
  angle: number,
): AutoMoviePhysicsProp.IFlutterPlan["regime"] {
  let turns: boolean = false;
  let swings: boolean = false;
  let peak: number = angle;
  let pivot: number = angle;
  let direction: number = 0;
  const visible: number = FILM_REFINEMENT_ANGLE * Quaternion.DEG2RAD;
  for (const t of fall.times) {
    const pitch: number = fall.at(t).x[4]!;
    if (direction * (pitch - peak) >= 0) {
      if (direction === 0 && Math.abs(pitch - peak) < visible) continue;
      if (direction === 0) direction = Math.sign(pitch - peak);
      peak = pitch;
      if (Math.abs(peak - pivot) >= Math.PI) turns = true;
    } else if (Math.abs(pitch - peak) >= visible) {
      if (Math.abs(peak - pivot) < Math.PI) swings = true;
      direction = -direction;
      pivot = peak;
      peak = pitch;
    }
  }
  if (turns && swings) return "chaotic";
  if (turns) return "tumble";
  if (swings || Math.abs(peak - angle) >= visible) return "flutter";
  return "steady";
}
